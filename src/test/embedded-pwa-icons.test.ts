import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const manifest = JSON.parse(readFileSync("public/app/manifest.webmanifest", "utf8"));
const html = readFileSync("public/app/index.html", "utf8");

// Cabecera PNG: ancho y alto (bytes 16-23), profundidad (24) y tipo de color (25; 2 = RGB, 6 = RGBA).
function pngInfo(path: string) {
  const buf = readFileSync(path);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), colorType: buf[25] };
}

describe("Íconos de la app (arranque, launcher y iOS)", () => {
  const icons = manifest.icons as Array<{ src: string; sizes: string; purpose: string }>;
  const file = (src: string) => `public/app/${src.replace("./", "").split("?")[0]}`;

  it("todo ícono del manifest existe y tiene el tamaño que declara", () => {
    for (const icon of icons) {
      expect(existsSync(file(icon.src))).toBe(true);
      const { width, height } = pngInfo(file(icon.src));
      expect(`${width}x${height}`).toBe(icon.sizes);
    }
  });

  it("los íconos 'any' tienen fondo transparente para fundirse con la pantalla de arranque", () => {
    for (const icon of icons.filter((i) => i.purpose === "any")) {
      expect(pngInfo(file(icon.src)).colorType).toBe(6);
    }
  });

  it("el ícono 'maskable' es opaco y el manifest conserva el fondo #070b14", () => {
    const mask = icons.find((i) => i.purpose === "maskable");
    expect(mask).toBeDefined();
    expect(pngInfo(file(mask!.src)).colorType).toBe(2);
    expect(manifest.background_color).toBe("#070b14");
  });

  it("el apple-touch-icon enlazado existe y es de 180x180", () => {
    expect(html).toContain('rel="apple-touch-icon" sizes="180x180" href="./pwa-icons/apple-touch-icon.png');
    const info = pngInfo("public/app/pwa-icons/apple-touch-icon.png");
    expect([info.width, info.height]).toEqual([180, 180]);
  });

  it("las URLs de los íconos cambian para que Android actualice la app instalada", () => {
    for (const icon of icons) expect(icon.src).toContain("?i=3");
  });
});
