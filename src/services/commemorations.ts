import type { Commemoration, CommemorationScope } from "../types/site";
import { safeUrl } from "./safeUrl";
import { wordpressApiUrl } from "./wordpressApiUrl";

const COMMEMORATIONS_ENDPOINT = wordpressApiUrl("portal/v1/comemoracoes");
const SCOPES: readonly CommemorationScope[] = [
  "institucional",
  "municipal",
  "estadual",
  "nacional",
  "internacional",
  "global",
];

function parseCommemoration(item: unknown): Commemoration {
  if (typeof item !== "object" || item === null) {
    throw new Error("Invalid commemoration in response");
  }
  const { id, title, scope, imageUrl, link } = item as Record<string, unknown>;

  if (
    typeof id !== "number" ||
    typeof title !== "string" ||
    typeof imageUrl !== "string" ||
    !SCOPES.includes(scope as CommemorationScope)
  ) {
    throw new Error("Invalid commemoration in response");
  }

  return {
    id,
    title: title.trim(),
    scope: scope as CommemorationScope,
    imageUrl: safeUrl(imageUrl) ?? "",
    link: safeUrl(link),
  };
}

export async function fetchCommemorations(): Promise<Commemoration[]> {
  const response = await fetch(COMMEMORATIONS_ENDPOINT, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Commemorations request failed: ${response.status}`);
  }

  const data = (await response.json()) as unknown;
  if (!Array.isArray(data)) {
    throw new Error("Commemorations response must be an array");
  }

  return data.map(parseCommemoration);
}
