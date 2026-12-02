export interface LinkItem {
  label: string;
  href: string;
  external?: boolean;
}

export type LinksCategory = "new" | "legacy" | "other";

export interface NavigationPageLink extends LinkItem {
  category: LinksCategory;
}

export interface LinksDirectoryCategory {
  id: LinksCategory;
  label: string;
  emptyMessage: string;
  links: LinkItem[];
}

export interface Post {
  id: number;
  title: string;
  slug: string;
  date: string;
  publishedAt?: string;
  imageUrl: string;
  link: string;
  content?: string;
  excerpt?: string;
}

export interface Birthday {
  id: number;
  name: string;
}

/** Abrangências em ordem de escala (menor → maior). */
export type CommemorationScope =
  | "institucional"
  | "municipal"
  | "estadual"
  | "nacional"
  | "internacional"
  | "global";

export interface Commemoration {
  id: number;
  title: string;
  scope: CommemorationScope;
  imageUrl: string;
  link: string | null;
}

export interface FooterLinkGroup {
  title: string;
  items: LinkItem[];
}

export interface HighlightLink {
  title: string;
  label: string;
  href: string;
}

export interface ContactInfo {
  address: string[];
  mapUrl?: string;
  phones: { label: string; value: string }[];
}
