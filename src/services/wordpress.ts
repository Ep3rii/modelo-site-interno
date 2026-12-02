import DOMPurify from "dompurify";

import placeholderImage from "../assets/images/placeholder-news.svg";
import { NEWS_POSTS_PER_PAGE } from "../config/site";
import type { Post } from "../types/site";
import { safeUrl } from "./safeUrl";
import { wordpressApiUrl } from "./wordpressApiUrl";

type WordPressPostApi = {
  id: number;
  slug: string;
  link: string;
  date: string;
  title?: {
    rendered?: string;
  };
  content?: {
    rendered?: string;
  };
  excerpt?: {
    rendered?: string;
  };
  _embedded?: {
    "wp:featuredmedia"?: Array<{
      source_url?: string;
    }>;
  };
};

const WORDPRESS_API_BASE_URL = wordpressApiUrl("wp/v2");
// Incorpora apenas a imagem destacada: "_embed=true" também traria dados dos
// autores (nome, slug, avatar), que o portal não usa.
const EMBED_PARAM = "_embed=wp:featuredmedia";

// Conteúdo publicado no WordPress não deve conter formulários nem estilos
// globais: evita phishing dentro de notícias e quebra do layout do portal.
const SANITIZE_OPTIONS = {
  FORBID_TAGS: ["form", "input", "button", "textarea", "select", "style"],
  FORBID_ATTR: ["formaction"],
};

function sanitize(html: string): string {
  return DOMPurify.sanitize(html, SANITIZE_OPTIONS);
}
export interface WordPressPostsPage {
  posts: Post[];
  totalPages: number;
}

function decodeHtmlEntities(value: string): string {
  const textarea = document.createElement("textarea");
  let decoded = value;

  for (let pass = 0; pass < 5; pass += 1) {
    textarea.innerHTML = decoded;
    const next = textarea.value;

    if (next === decoded) {
      break;
    }

    decoded = next;
  }

  return decoded;
}

function decodeRenderedContent(html: string): string {
  const document = new DOMParser().parseFromString(html, "text/html");
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let currentNode = walker.nextNode();

  while (currentNode) {
    textNodes.push(currentNode as Text);
    currentNode = walker.nextNode();
  }

  for (const textNode of textNodes) {
    textNode.nodeValue = decodeHtmlEntities(textNode.nodeValue ?? "");
  }

  return document.body.innerHTML;
}

export function enhanceMedia(html: string): string {
  const document = new DOMParser().parseFromString(html, "text/html");

  for (const image of document.querySelectorAll("img")) {
    image.setAttribute("loading", "lazy");
    image.setAttribute("decoding", "async");
    if (!image.closest("a") && !image.matches(".emoji, .wp-smiley")) {
      image.setAttribute("data-zoomable", "");
      image.setAttribute("tabindex", "0");
      image.setAttribute("role", "button");
      image.setAttribute(
        "aria-label",
        `Ampliar imagem${image.alt ? `: ${image.alt}` : ""}`,
      );
    }
  }
  for (const video of document.querySelectorAll("video")) {
    video.setAttribute("preload", "metadata");
    video.setAttribute("playsinline", "");

    const wrapper = document.createElement("div");
    wrapper.className = "media-zoom";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "media-zoom-button";
    button.setAttribute("data-zoom-video", "");
    button.textContent = "Ampliar";
    video.replaceWith(wrapper);
    wrapper.append(video, button);
  }

  return document.body.innerHTML;
}

function normalizePost(post: WordPressPostApi): Post {
  const featuredImage =
    safeUrl(post._embedded?.["wp:featuredmedia"]?.[0]?.source_url) ??
    placeholderImage;

  return {
    id: post.id,
    slug: post.slug,
    title: decodeHtmlEntities(post.title?.rendered ?? "Sem título"),
    date: new Date(post.date).toLocaleDateString("pt-BR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    publishedAt: post.date,
    imageUrl: featuredImage,
    link: safeUrl(post.link) ?? "",
    content: enhanceMedia(
      sanitize(decodeRenderedContent(post.content?.rendered ?? "")),
    ),
    excerpt: sanitize(decodeRenderedContent(post.excerpt?.rendered ?? "")),
  };
}

export async function fetchWordPressPosts(
  page = 1,
  perPage = NEWS_POSTS_PER_PAGE,
): Promise<WordPressPostsPage> {
  const response = await fetch(
    `${WORDPRESS_API_BASE_URL}/posts?per_page=${perPage}&page=${page}&${EMBED_PARAM}`,
    {
      headers: {
        Accept: "application/json",
        "Cache-Control": "no-cache",
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(`WordPress API request failed: ${response.status}`);
  }

  const data = (await response.json()) as WordPressPostApi[];

  if (!Array.isArray(data) || data.length === 0) {
    return { posts: [], totalPages: 1 };
  }

  const totalPages = Number(response.headers.get("X-WP-TotalPages")) || 1;
  const posts = [...data]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, perPage)
    .map(normalizePost);

  return { posts, totalPages };
}

export async function fetchWordPressPostBySlug(
  slug: string,
): Promise<Post | null> {
  const response = await fetch(
    `${WORDPRESS_API_BASE_URL}/posts?slug=${encodeURIComponent(slug)}&${EMBED_PARAM}`,
    {
      headers: {
        Accept: "application/json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(`WordPress API request failed: ${response.status}`);
  }

  const data = (await response.json()) as WordPressPostApi[];
  const post = Array.isArray(data) ? data[0] : null;

  return post ? normalizePost(post) : null;
}
