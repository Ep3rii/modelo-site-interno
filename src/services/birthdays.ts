import type { Birthday } from "../types/site";
import { wordpressApiUrl } from "./wordpressApiUrl";

const BIRTHDAYS_ENDPOINT = wordpressApiUrl("portal/v1/aniversariantes");

export async function fetchBirthdays(): Promise<Birthday[]> {
  const response = await fetch(BIRTHDAYS_ENDPOINT, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Birthdays request failed: ${response.status}`);
  }

  const data = (await response.json()) as unknown;
  if (!Array.isArray(data)) {
    throw new Error("Birthdays response must be an array");
  }

  return data.map((item: unknown) => {
    if (
      typeof item !== "object" ||
      item === null ||
      !("id" in item) ||
      typeof item.id !== "number" ||
      !("name" in item) ||
      typeof item.name !== "string" ||
      item.name.trim().length === 0
    ) {
      throw new Error("Invalid birthday in response");
    }

    const birthday: Birthday = { id: item.id, name: item.name.trim() };
    return birthday;
  });
}
