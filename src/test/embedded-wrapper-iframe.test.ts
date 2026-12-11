import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const indexTsx = readFileSync("src/routes/index.tsx", "utf8");
const render = indexTsx.slice(indexTsx.indexOf("    <div\n      ref={boxRef}"));

describe("Página que contiene la app (iframe): funciona en TV viejas", () => {
  it("el contenedor y el iframe usan estilos en línea, sin clases de Tailwind ni dvh", () => {
    expect(render).not.toContain("className");
    expect(render).not.toContain("dvh");
    expect(render).toContain('position: "fixed"');
    expect(render).toContain('width: "100vw"');
    expect(render).toContain('height: "100vh"');
    expect(render).toContain(
      'style={{ display: "block", width: "100%", height: "100%", border: 0 }}',
    );
  });

  it("conserva los márgenes de seguridad (notch) y ajusta el alto real de la ventana en px", () => {
    expect(render).toContain("env(safe-area-inset-top, 0px)");
    expect(indexTsx).toContain("box.style.height = `${window.innerHeight}px`;");
    expect(indexTsx).toContain('window.addEventListener("orientationchange", fitHeight);');
    expect(indexTsx).toContain('window.removeEventListener("resize", fitHeight);');
  });

  it("no cambia lo que ya funcionaba: ruta de la app, permisos del iframe, foco y salto directo en TV", () => {
    expect(render).toContain('src="/app/index.html"');
    expect(render).toContain('allow="autoplay; fullscreen; encrypted-media"');
    expect(render).toContain("allowFullScreen");
    expect(indexTsx).toContain(
      'window.location.replace("/app/index.html" + window.location.search + window.location.hash);',
    );
    expect(indexTsx).toContain('window.addEventListener("keydown", forwardKey, true);');
  });
});

it("expone window.xeNativeBack en la ruta raíz y lo reenvía al iframe", () => {
  expect(indexTsx).toContain("winWithBack.xeNativeBack = () =>");
  expect(indexTsx).toContain("child.xeNativeBack()");
  expect(indexTsx).toContain("delete winWithBack.xeNativeBack");
});
