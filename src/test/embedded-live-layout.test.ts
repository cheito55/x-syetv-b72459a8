import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");
const block = theme.slice(theme.indexOf("PC y TV · reproductor de canales adaptable a la pantalla"));

// Mismas funciones que usa el CSS: max(), min() y porcentajes del ancho de la página.
const playerLeft = (pageWidth: number) => Math.max(200, pageWidth / 2 - 802);
const playerWidth = (pageWidth: number) => Math.min(pageWidth - 696, 1308);
const arrowLeft = playerLeft;
const drawerLeft = (pageWidth: number) => Math.max(236, pageWidth / 2 - 766);

// Borde derecho de los botones del menú en coordenadas de la página:
// ::before del menú = left 14 + width 196 = 210 en pantalla; .home-pages empieza en 42.
const MENU_EDGE = 14 + 196 - 42;
// La lista de canales: right 24 + width 440 desde el borde derecho de la página.
const listLeft = (pageWidth: number) => pageWidth - 24 - 440;

describe("Reproductor y categorías de canales, más a la izquierda y alineados", () => {
  it("usa la misma separación de 32px entre el menú y el reproductor que entre el reproductor y la lista", () => {
    for (const pageWidth of [1324, 1830, 2004]) {
      const left = playerLeft(pageWidth);
      const right = left + playerWidth(pageWidth);
      expect(left - MENU_EDGE).toBe(32);
      expect(listLeft(pageWidth) - right).toBe(32);
    }
  });

  it("en pantallas muy anchas queda centrado y nunca pasa del tope 1308", () => {
    const pageWidth = 2400;
    const left = playerLeft(pageWidth);
    const right = left + playerWidth(pageWidth);
    expect(playerWidth(pageWidth)).toBe(1308);
    expect(left - MENU_EDGE).toBe(listLeft(pageWidth) - right);
  });

  it("la flecha y la fila de categorías siguen el borde izquierdo del reproductor", () => {
    for (const pageWidth of [1324, 1830, 2004, 2400]) {
      expect(arrowLeft(pageWidth)).toBe(playerLeft(pageWidth));
      expect(drawerLeft(pageWidth) - arrowLeft(pageWidth)).toBe(36);
    }
  });

  it("el CSS usa exactamente esas fórmulas para TV y PC", () => {
    expect(block).toContain("left: max(200px, calc(50% - 802px)) !important;");
    expect(block).toContain("width: min(calc(100% - 696px), 1308px) !important;");
    expect(block).toMatch(/live-cats-arrow\.is-left[\s\S]{0,200}left: max\(200px, calc\(50% - 802px\)\) !important;/);
    expect(block).toMatch(/live-cats-drawer,[\s\S]{0,120}left: max\(236px, calc\(50% - 766px\)\) !important;/);
    expect(block).toContain("html.xe-device-tv #screen-home .live-bottom-bar");
  });

  it("deja la posición fija anterior como respaldo para navegadores sin aspect-ratio", () => {
    expect(theme).toMatch(/html\.xe-device-tv #screen-home \.live-cats-drawer\s*\{[^}]*left:\s*308px/);
    expect(theme).toContain("html.xe-device-tv #screen-home .live-cats-arrow.is-left { left: 272px; }");
  });
});
