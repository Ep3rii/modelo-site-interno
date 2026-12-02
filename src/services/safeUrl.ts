/**
 * Aceita apenas URLs http(s) absolutas ou caminhos relativos ao próprio site.
 * Bloqueia esquemas perigosos (javascript:, data:, vbscript: etc.) vindos da API.
 */
export function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }
  try {
    // A base só resolve caminhos relativos; o que importa é o protocolo final.
    const url = new URL(trimmed, "https://base.invalid/");
    return url.protocol === "http:" || url.protocol === "https:"
      ? trimmed
      : null;
  } catch {
    return null;
  }
}
