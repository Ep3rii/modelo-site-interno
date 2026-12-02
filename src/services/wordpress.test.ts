// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { safeUrl } from "./safeUrl";
import { enhanceMedia } from "./wordpress";

describe("enhanceMedia", () => {
  it("torna imagens ampliaveis e lazy", () => {
    const html = enhanceMedia('<img src="a.jpg" alt="Foto">');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain("data-zoomable");
    expect(html).toContain('aria-label="Ampliar imagem: Foto"');
  });

  it("nao torna ampliaveis imagens dentro de links ou emojis", () => {
    expect(enhanceMedia('<a href="x"><img src="a.jpg"></a>')).not.toContain(
      "data-zoomable",
    );
    expect(enhanceMedia('<img class="emoji" src="a.png">')).not.toContain(
      "data-zoomable",
    );
  });

  it("envolve videos com botao de ampliar", () => {
    const html = enhanceMedia('<video src="v.mp4"></video>');
    expect(html).toContain('class="media-zoom"');
    expect(html).toContain("data-zoom-video");
    expect(html).toContain('preload="metadata"');
  });
});

describe("safeUrl", () => {
  it("aceita http(s) e caminhos relativos", () => {
    expect(safeUrl("https://example.com/a.png")).toBe(
      "https://example.com/a.png",
    );
    expect(safeUrl("/wp-content/a.png")).toBe("/wp-content/a.png");
  });

  it("rejeita esquemas perigosos e valores invalidos", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl(" JAVASCRIPT:alert(1)")).toBeNull();
    expect(safeUrl("data:text/html,<script>")).toBeNull();
    expect(safeUrl("")).toBeNull();
    expect(safeUrl(42)).toBeNull();
  });
});
