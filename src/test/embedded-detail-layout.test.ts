import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");

function px(selector: string, property: string, from = 0): number {
  const start = theme.indexOf(selector, from);
  if (start < 0) throw new Error(`Missing rule: ${selector}`);
  const body = theme.slice(start, theme.indexOf("}", start));
  const match = new RegExp(`${property}:\\s*(\\d+)px`).exec(body);
  if (!match) throw new Error(`Missing ${property} in ${selector}`);
  return Number(match[1]);
}

describe("Ficha de película/serie en TV y PC: fila de botones", () => {
  const tail = theme.indexOf("TV y PC · ficha de película/serie: fila de botones");
  const playerBottom = 74 + 428; // .detail-player: top 74 + height 428
  const recommendationsTop = 582; // .detail-bottom (Quizás te guste)
  const top = px("html.xe-device-tv #screen-detail .detail-buttons,\nhtml.xe-device-pc #screen-detail .detail-buttons", "top", tail);
  const height = px("html.xe-device-tv #screen-detail #detail-buttons .detail-btn,\nhtml.xe-device-pc #screen-detail #detail-buttons .detail-btn {", "height", tail);

  it("quedó más delgada y más separada del reproductor que antes (62px a 10px del reproductor)", () => {
    expect(height).toBeLessThan(62);
    expect(top - playerBottom).toBeGreaterThan(10);
  });

  it("sigue entrando antes de «Quizás te guste» con aire y sin quedar por debajo del mínimo de TV", () => {
    expect(top + height).toBeLessThan(recommendationsTop);
    expect(theme.slice(tail)).toContain("min-height: 0 !important;");
  });

  it("el texto de los botones se centra con la nueva altura", () => {
    expect(px("html.xe-device-tv #screen-detail #detail-buttons .detail-btn span,\nhtml.xe-device-pc #screen-detail #detail-buttons .detail-btn span", "line-height", tail)).toBe(height);
  });

  it("PC usa exactamente las mismas medidas que TV", () => {
    const block = theme.slice(tail);
    for (const selector of [
      ".detail-buttons,",
      "#detail-buttons .detail-btn,",
      "#detail-buttons .detail-btn span,",
    ]) {
      expect(block).toContain(`html.xe-device-tv #screen-detail ${selector}\nhtml.xe-device-pc #screen-detail`);
    }
  });
});
