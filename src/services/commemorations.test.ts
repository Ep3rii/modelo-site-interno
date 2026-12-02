import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchCommemorations } from "./commemorations";

const commemoration = {
  id: 1,
  title: "Dia comemorativo",
  scope: "municipal",
  imageUrl: "",
  link: null,
};

function mockResponse(data: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => data,
    }),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("fetchCommemorations", () => {
  it("aceita datas com e sem imagem na mesma resposta", async () => {
    const withImage = {
      ...commemoration,
      id: 2,
      imageUrl: "https://wordpress.example.com/data.webp",
    };
    mockResponse([commemoration, withImage]);

    await expect(fetchCommemorations()).resolves.toEqual([
      commemoration,
      withImage,
    ]);
  });

  it("mantem a lista vazia quando nao ha datas ativas", async () => {
    mockResponse([]);
    await expect(fetchCommemorations()).resolves.toEqual([]);
  });

  it("continua rejeitando imagens com tipo invalido", async () => {
    mockResponse([{ ...commemoration, imageUrl: 123 }]);
    await expect(fetchCommemorations()).rejects.toThrow(
      "Invalid commemoration in response",
    );
  });

  it("aceita as abrangencias internacional e global", async () => {
    const internacional = { ...commemoration, id: 3, scope: "internacional" };
    const global = { ...commemoration, id: 4, scope: "global" };
    mockResponse([internacional, global]);

    await expect(fetchCommemorations()).resolves.toEqual([
      internacional,
      global,
    ]);
  });

  it("continua rejeitando abrangencia invalida", async () => {
    mockResponse([{ ...commemoration, scope: "invalida" }]);
    await expect(fetchCommemorations()).rejects.toThrow(
      "Invalid commemoration in response",
    );
  });
});

describe("fetchCommemorations - URLs", () => {
  it("descarta links e imagens com esquemas perigosos", async () => {
    mockResponse([
      {
        ...commemoration,
        imageUrl: "javascript:alert(1)",
        link: "javascript:alert(1)",
      },
    ]);
    await expect(fetchCommemorations()).resolves.toEqual([
      { ...commemoration, imageUrl: "", link: null },
    ]);
  });
});
