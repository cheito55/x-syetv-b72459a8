import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ctl = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
const start = ctl.indexOf("function xeScrollCardIntoView(e){");
const end = ctl.indexOf("function Ue(e){");

type El = Record<string, any>;

function run(opts: { rowTop: number; secH: number; viewH: number; scrollTop?: number; col: number; kids: number[]; cardW: number; trackW: number; scrollLeft?: number }) {
  const pg: El = { clientHeight: opts.viewH, scrollTop: opts.scrollTop ?? 0 };
  const sec: El = { offsetHeight: opts.secH, offsetTop: opts.rowTop };
  const tr: El = {
    parentNode: sec,
    clientWidth: opts.trackW,
    scrollLeft: opts.scrollLeft ?? 0,
    children: opts.kids.map((l) => ({ offsetLeft: l })),
  };
  const card: El = { _trackEl: tr, _pageEl: pg, _colIdx: opts.col, _rowTop: opts.rowTop, offsetWidth: opts.cardW };
  const win = { getComputedStyle: () => ({ paddingLeft: "12px" }) };
  new Function("window", `${ctl.slice(start, end)}; xeScrollCardIntoView(arguments[1]);`)(win, card);
  return { pg, tr };
}

describe("TV/PC · desplazamiento de las filas de portadas con medidas reales", () => {
  it("el código nuevo está y solo se usa en TV/PC (el móvil conserva el cálculo anterior)", () => {
    expect(start).toBeGreaterThan(0);
    expect(ctl).toContain("if(xeIsTvOrPc()){xeScrollCardIntoView(e);return;}var cLeft=10+256*e._colIdx");
  });

  it("al bajar a una fila, queda entera (portadas + títulos) dentro de la pantalla", () => {
    // fila de 482 px (tarjetas de 403): antes se suponían 415 y la fila quedaba ~66 px cortada abajo
    const { pg } = run({ rowTop: 1340, secH: 482, viewH: 927, scrollTop: 0, col: 0, kids: [12, 313], cardW: 275, trackW: 1781 });
    expect(pg["scrollTop"]).toBe(1340 + 482 + 16 - 927);
    expect(1340 + 482 - pg["scrollTop"]).toBeLessThanOrEqual(927);
  });

  it("al subir, deja el título de la fila a la vista", () => {
    const { pg } = run({ rowTop: 860, secH: 482, viewH: 927, scrollTop: 900, col: 0, kids: [12, 313], cardW: 275, trackW: 1781 });
    expect(pg["scrollTop"]).toBe(820);
  });

  it("si la fila es más alta que la pantalla, prioriza mostrar el título", () => {
    const { pg } = run({ rowTop: 1000, secH: 1200, viewH: 927, scrollTop: 0, col: 0, kids: [12, 313], cardW: 275, trackW: 1781 });
    expect(pg["scrollTop"]).toBe(960);
  });

  it("no mueve la página si la fila ya se ve completa", () => {
    const { pg } = run({ rowTop: 860, secH: 482, viewH: 927, scrollTop: 440, col: 0, kids: [12, 313], cardW: 275, trackW: 1781 });
    expect(pg["scrollTop"]).toBe(440);
  });

  it("horizontal: usa la separación real entre tarjetas (no 256 px fijos)", () => {
    // pitch 301 → la tarjeta 14 empieza en 12 + 14 * 301 = 4226 y termina en 4501
    const { tr } = run({ rowTop: 860, secH: 482, viewH: 927, col: 14, kids: [12, 313], cardW: 275, trackW: 1781 });
    expect(tr["scrollLeft"]).toBe(4226 + 275 - 1781 + 50);
    // la tarjeta queda visible: dentro de [scrollLeft, scrollLeft + 1781]
    expect(4226).toBeGreaterThanOrEqual(tr["scrollLeft"]);
    expect(4501).toBeLessThanOrEqual(tr["scrollLeft"] + 1781);
  });

  it("horizontal: al volver a la primera tarjeta la fila vuelve al inicio", () => {
    const { tr } = run({ rowTop: 860, secH: 482, viewH: 927, col: 0, kids: [12, 313], cardW: 275, trackW: 1781, scrollLeft: 2400 });
    expect(tr["scrollLeft"]).toBe(0);
  });
});
