/**
 * Identidade do portal. Ajuste estes valores ao adotar o modelo em um novo
 * projeto (lembre-se também do <title> em index.html).
 */
export const SITE_NAME = "Portal Interno";
export const ORGANIZATION_NAME = "Sua Organização";
export const APP_BASE_URL = import.meta.env.BASE_URL;

export const NEWS_POSTS_PER_PAGE = 9;
export const POSTS_REFRESH_INTERVAL_MS = 30_000;
export const SIDEBAR_REFRESH_INTERVAL_MS = 30 * 60_000;
export const NEWS_POSTS_PER_PAGE_MOBILE = 5;
export const NEWS_POSTS_PER_PAGE_TABLET = 6;

// Card height (360px) plus the grid gap, used to fit rows to the aside height.
export const NEWS_CARD_ROW_HEIGHT = 372;
export const NEWS_MIN_ROWS = 2;
export const NEWS_MAX_ROWS = 4;
