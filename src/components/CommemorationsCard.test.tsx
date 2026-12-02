// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCommemorations } from "../hooks/useCommemorations";
import type { Commemoration } from "../types/site";
import { CommemorationsCard } from "./CommemorationsCard";

vi.mock("../hooks/useCommemorations", () => ({
  useCommemorations: vi.fn(),
}));

const commemoration: Commemoration = {
  id: 1,
  title: "Dia comemorativo",
  scope: "municipal",
  imageUrl: "",
  link: null,
};

function render(items: Commemoration[]) {
  vi.mocked(useCommemorations).mockReturnValue(items);
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<CommemorationsCard />);
  return container;
}

afterEach(() => vi.clearAllMocks());

describe("CommemorationsCard", () => {
  it("mostra titulo e abrangencia sem criar imagem vazia", () => {
    const card = render([commemoration]);
    expect(card.textContent).toContain(commemoration.title);
    expect(card.textContent).toContain("Municipal");
    expect(card.querySelector("img")).toBeNull();
  });

  it("mostra os selos Internacional e Global", () => {
    const card = render([
      { ...commemoration, id: 2, scope: "internacional" },
      { ...commemoration, id: 3, scope: "global" },
    ]);
    expect(card.textContent).toContain("Internacional");
    expect(card.textContent).toContain("Global");
  });

  it("aplica o link ao titulo quando nao ha imagem", () => {
    const card = render([
      { ...commemoration, link: "https://www.example.com/data" },
    ]);
    const link = card.querySelector("a");
    expect(link?.getAttribute("href")).toBe("https://www.example.com/data");
    expect(link?.textContent).toBe(commemoration.title);
  });

  it("preserva imagem, titulo e link das datas com imagem", () => {
    const card = render([
      {
        ...commemoration,
        imageUrl: "https://wordpress.example.com/data.webp",
        link: "https://www.example.com/data",
      },
    ]);
    const image = card.querySelector("a img");
    expect(image?.getAttribute("src")).toBe(
      "https://wordpress.example.com/data.webp",
    );
    expect(image?.getAttribute("alt")).toBe(commemoration.title);
    expect(card.querySelector("p")?.textContent).toBe(commemoration.title);
  });

  it("continua oculto quando nao ha datas ativas", () => {
    expect(render([]).innerHTML).toBe("");
  });
});
