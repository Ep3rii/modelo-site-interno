import { describe, expect, it } from "vitest";

import {
  NEWS_MAX_ROWS,
  NEWS_MIN_ROWS,
  NEWS_POSTS_PER_PAGE,
  NEWS_POSTS_PER_PAGE_MOBILE,
  NEWS_POSTS_PER_PAGE_TABLET,
} from "../config/site";
import type { Post } from "../types/site";
import { computeFeedPageSize } from "./useFeedPageSize";
import { samePosts } from "./useWordPressPosts";

const post = (overrides: Partial<Post> = {}): Post => ({
  id: 1,
  title: "Titulo",
  slug: "titulo",
  date: "01/01/2025",
  imageUrl: "",
  link: "",
  ...overrides,
});

describe("computeFeedPageSize", () => {
  it("usa o limite mobile abaixo de 640px", () => {
    expect(computeFeedPageSize(390, 2000)).toBe(NEWS_POSTS_PER_PAGE_MOBILE);
  });

  it("usa o limite tablet entre 640px e 1023px", () => {
    expect(computeFeedPageSize(800, 2000)).toBe(NEWS_POSTS_PER_PAGE_TABLET);
  });

  it("usa o padrao no desktop sem altura medida", () => {
    expect(computeFeedPageSize(1366, 0)).toBe(NEWS_POSTS_PER_PAGE);
  });

  it("limita as linhas e usa 2 colunas ate 1279px", () => {
    expect(computeFeedPageSize(1100, 1)).toBe(NEWS_MIN_ROWS * 2);
    expect(computeFeedPageSize(1100, 99999)).toBe(NEWS_MAX_ROWS * 2);
  });

  it("usa 3 colunas a partir de 1280px", () => {
    expect(computeFeedPageSize(1366, 99999)).toBe(NEWS_MAX_ROWS * 3);
  });
});

describe("samePosts", () => {
  it("considera iguais listas identicas", () => {
    expect(samePosts([post()], [post()])).toBe(true);
  });

  it("detecta tamanho diferente", () => {
    expect(samePosts([post()], [])).toBe(false);
  });

  it("detecta alteracao de conteudo", () => {
    expect(samePosts([post()], [post({ content: "novo" })])).toBe(false);
  });
});
