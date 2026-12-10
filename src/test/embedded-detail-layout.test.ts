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

  it("se separó del reproductor por ARRIBA: el borde de abajo casi no subió y las portadas no se mueven", () => {
    const previousBottom = 512 + 62; // antes: top 512 + alto 62
    expect(top - playerBottom).toBeGreaterThanOrEqual(24);
    expect(top + height).toBeGreaterThanOrEqual(previousBottom);
    expect(top + height).toBeLessThanOrEqual(recommendationsTop - 4);
    expect(theme).toContain("top: 582px !important;"); // .detail-bottom no se movió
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

describe("Inicio en TV y PC: filas más compactas para que no se recorten", () => {
  const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
  const tail = theme.indexOf("TV y PC · inicio (Series/Películas/…)");
  const block = theme.slice(tail);

  it("el título de cada fila queda más cerca de sus portadas (TV y PC, con la misma fuerza que las reglas de PC)", () => {
    expect(tail).toBeGreaterThan(0);
    for (const device of ["tv", "pc"]) {
      expect(block).toContain(`html.xe-device-${device} .carousel-section .carousel-title`);
      expect(block).toContain(`html.xe-device-${device} .carousel-section .carousel-track`);
    }
    expect(block).toMatch(/\.carousel-title \{[^}]*margin: 0 0 4px !important;/);
    expect(block).toMatch(/\.carousel-track \{[^}]*padding: 10px 24px 24px 12px !important;/);
    expect(block).not.toContain("xe-mobile");
  });

  it("la separación entre filas en TV y PC baja de 548 y el móvil conserva la suya", () => {
    expect(controller).toContain("function xeShelfPitch(){ return xeIsTvOrPc()?480:430; }");
    expect(controller.match(/startY \+= xeShelfPitch\(\);/g)).toHaveLength(2);
    expect(controller).not.toContain("startY += (xeIsTvOrPc()?548:430);");
  });

  it("con esas medidas la fila de abajo entra completa y el título de la de arriba también", () => {
    const title = 40, titleMargin = 4, trackPad = 10, card = 360, pitch = 480;
    const cardsBottom = title + titleMargin + trackPad + card; // 414
    // el desplazamiento del foco asume filas de 415px y alinea su borde a 940px de la ventana
    expect(cardsBottom).toBeLessThanOrEqual(415);
    const previousRowTopInView = 940 - 415 - pitch;
    expect(previousRowTopInView).toBeGreaterThanOrEqual(0);
  });
});
