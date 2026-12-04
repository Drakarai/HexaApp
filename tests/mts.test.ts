/**
 * La pestaña MTs de Equipo y PC: la tabla de cada juego, la de una ROM
 * randomizada sacada de su code.bin y el bolsillo de MT de la partida.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  etiquetaDeNumero,
  mtDelObjetoGen7,
  mtsDeLaRom,
  mtsDelJuego,
  numeroDeEtiqueta,
  tablaDeMtsDelCodeBin,
} from "@/lib/mts";
import { leerPartidaOficial } from "@/lib/partida/oficial";
import { partidaUSUMConMod, pk } from "./partidas-falsas";
import tablas from "@/lib/partida/oficial-tablas.json";
import { movimientoPorSlug } from "@/lib/movimientos";

/** Un code.bin de mentira con la tabla donde la tiene USUM: objetos y, 0x1FA bytes después, movimientos */
function codeBin(movimientos: number[], copias = 1) {
  const c = new Uint8Array(0x10000);
  const objetos = Array.from({ length: 100 }, (_, i) => (i < 92 ? 328 + i : [618, 619, 620, 690, 691, 692, 693, 694][i - 92]));
  for (let k = 0; k < copias; k++) {
    const base = 0x1000 + k * 0x4000;
    objetos.forEach((o, i) => ((c[base + i * 2] = o & 0xff), (c[base + i * 2 + 1] = o >> 8)));
    movimientos.forEach((m, i) => ((c[base + 0x1fa + i * 2] = m & 0xff), (c[base + 0x1fa + i * 2 + 1] = m >> 8)));
  }
  return c;
}

describe("MTs", () => {
  test("la lista de cada juego: con sus MO hasta la 6ª y sin ellas en la 7ª", () => {
    const rojo = mtsDelJuego("rojo")!;
    assert.equal(rojo.filter((m) => m.numero <= 100).length, 50);
    assert.deepEqual(rojo.filter((m) => m.numero > 100).map((m) => m.etiqueta), ["MO01", "MO02", "MO03", "MO04", "MO05"]);
    assert.equal(rojo.find((m) => m.etiqueta === "MO01")?.slug, "cut");
    const usum = mtsDelJuego("ultraluna")!;
    assert.equal(usum.length, 100);
    // La MT49 de Ultrasol y Ultraluna es Eco Voz (la de Hauoli)
    assert.equal(usum[48].slug, "echoed-voice");
    assert.equal(mtsDelJuego(null), null);
    assert.equal(numeroDeEtiqueta("MO02"), 102);
    assert.equal(etiquetaDeNumero(7), "MT07");
  });

  test("la tabla de una ROM randomizada sale de su code.bin y va encima de la del juego", () => {
    // La de la ROM del Hexalocke 3 de Draka: la MT49 es Recuperación (105)
    const movimientos = Array.from({ length: 100 }, (_, i) => (i === 48 ? 105 : 83 + i));
    assert.deepEqual(tablaDeMtsDelCodeBin(codeBin(movimientos)), movimientos);
    // El archivo pequeño que se reparte en vez del code.bin: solo la tabla (706 bytes)
    assert.deepEqual(tablaDeMtsDelCodeBin(codeBin(movimientos).slice(0x1000, 0x1000 + 0x1fa + 200)), movimientos);
    // Dos tablas, o ninguna: no es el archivo que se busca
    assert.equal(tablaDeMtsDelCodeBin(codeBin(movimientos, 2)), null);
    assert.equal(tablaDeMtsDelCodeBin(new Uint8Array(0x10000)), null);
    const delJuego = mtsDelJuego("ultrasol")!;
    const puesta = mtsDeLaRom(delJuego, delJuego.map((m) => (m.numero === 49 ? "recover" : m.slug)));
    assert.equal(puesta[48].slug, "recover");
    assert.equal(puesta[0].slug, delJuego[0].slug);
  });

  test("se conocen los movimientos más nuevos, también los de 1 PP que sí se aprenden", () => {
    const porNumero = (tablas as { movimientos: Record<string, string> }).movimientos;
    // Luz Devastadora (Leyendas Z-A), la MT29 de la ROM de Hugo, y Plegaria Vital
    assert.equal(porNumero["920"], "nihil-light");
    assert.equal(movimientoPorSlug("nihil-light")?.n, "Luz Devastadora");
    assert.equal(porNumero["863"], "revival-blessing");
    assert.equal(movimientoPorSlug("revival-blessing")?.n, "Plegaria Vital");
    // Esquema sí; los Z y Forcejeo, no
    assert.ok(movimientoPorSlug("sketch"));
    assert.equal(movimientoPorSlug("catastropika"), undefined);
    assert.equal(movimientoPorSlug("struggle"), undefined);
  });

  test("el bolsillo de MT de la partida de la 7ª", () => {
    assert.equal(mtDelObjetoGen7(328), 1);
    assert.equal(mtDelObjetoGen7(419), 92);
    assert.equal(mtDelObjetoGen7(694), 100);
    assert.equal(mtDelObjetoGen7(50), null);
    const sav = partidaUSUMConMod(pk("ludicolo.pk7"), { habilidad: 33, objeto: 0 });
    // MT01, MT49 y MT100 en el bolsillo de MT (0x9C4), con su cantidad en los bits de arriba
    for (const [i, objeto] of [376, 328, 694].entries()) {
      const v = (objeto | (1 << 10)) >>> 0;
      sav.set([v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, v >>> 24], 0x9c4 + i * 4);
    }
    assert.deepEqual(leerPartidaOficial(sav).mts, [1, 49, 100]);
  });
});
