const configuredApiBase = import.meta.env.VITE_WORDPRESS_API_BASE_URL;
const apiBase = (configuredApiBase || import.meta.env.BASE_URL).replace(
  /\/+$/,
  "",
);

export function wordpressApiUrl(endpoint: string): string {
  return `${apiBase}/wp-json/${endpoint.replace(/^\/+/, "")}`;
}
