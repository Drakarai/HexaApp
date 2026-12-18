/**
 * Los checkpoints de jornada de los level caps y lo que le toca a cada uno.
 */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  capParaCombatir,
  checkpointAbierto,
  checkpointsDelLocke,
  jornadaJugada,
  miParteDeLaJornada,
} from "@/lib/checkpoints";
import { combate } from "./ayudas";

const hito = (label: string, jornadaDespues = false) => ({ id: label, label, jornadaDespues });
const jornada = (id: string, matches: ReturnType<typeof combate>[] = [], royales: { participantes: string[]; ganado: boolean }[] = []) => ({
  id,
  label: id,
  milestone: null,
  matches,
  royales,
});

describe("checkpoints", () => {
  const hitos = [hito("Brock"), hito("Misty", true), hito("Surge"), hito("Erika", true)];

  test("el primer checkpoint es la primera jornada, el segundo la segunda", () => {
    const cps = checkpointsDelLocke(hitos, [jornada("J1"), jornada("J2")]);
    assert.deepEqual(cps.map((c) => [c.hito.label, c.jornada?.id, c.numero]), [
      ["Misty", "J1", 1],
      ["Erika", "J2", 2],
    ]);
  });
  test("una jornada sin combates no está jugada", () => {
    assert.equal(jornadaJugada(jornada("J1")), false);
  });
  test("toca jornada cuando todos pasan el hito y no está jugada", () => {
    const cps = checkpointsDelLocke(hitos, [jornada("J1", [combate("a", "b")])]);
    assert.equal(checkpointAbierto(cps, 1), null); // solo Brock pasado
    assert.equal(checkpointAbierto(cps, 2)?.numero, 1); // Misty pasado por todos
  });
  test("jugada la jornada, ya no toca", () => {
    const cps = checkpointsDelLocke(hitos, [jornada("J1", [combate("a", "b", "a")])]);
    assert.equal(checkpointAbierto(cps, 2), null);
  });
});

describe("lo que le toca a cada uno en la jornada", () => {
  const j = jornada("J3", [combate("alex", "enzo"), combate("hector", "rodri"), combate("draka", "pablo", "draka")]);
  test("su rival", () => {
    const r = miParteDeLaJornada(j, "hector");
    assert.equal(r.tipo === "rival" && r.rivalId, "rodri");
  });
  test("si el rival está fuera, no hay que jugarlo", () => {
    const r = miParteDeLaJornada(j, "enzo", new Set(["alex"]));
    assert.equal(r.tipo, "porRetirada");
  });
  test("si ya lo jugó", () => assert.equal(miParteDeLaJornada(j, "pablo").tipo, "hecho"));
  test("si descansa", () => assert.equal(miParteDeLaJornada(j, "lara").tipo, "fuera"));
  test("en un royale", () => {
    const r = miParteDeLaJornada(jornada("J4", [], [{ participantes: ["a", "b", "c"], ganado: false }]), "b");
    assert.equal(r.tipo, "royale");
  });
});

describe("el nivel para combatir (exportar a Showdown)", () => {
  // Brock al 12 con jornada detrás, Misty al 16
  const caps = (superados: number) =>
    [hito("Brock", true), hito("Misty"), hito("Surge", true)].map((h, i) => ({
      ...h,
      cap: [12, 16, 20][i],
      superado: i < superados,
    }));

  test("sin nada pasado, el primero", () => {
    assert.deepEqual(capParaCombatir(caps(0), [], "a"), { cap: 12, jornada: false });
  });
  test("pasado el del 12 y con jornada por jugar, al 12 y debiéndola", () => {
    assert.deepEqual(capParaCombatir(caps(1), [jornada("J1", [combate("a", "b")])], "a"), { cap: 12, jornada: true });
  });
  test("también si la jornada aún no está creada", () => {
    assert.deepEqual(capParaCombatir(caps(1), [], "a"), { cap: 12, jornada: true });
  });
  test("jugado su combate, sigue al 12 (el último que ha pasado) pero ya no la debe", () => {
    const j = jornada("J1", [{ ...combate("a", "b"), winnerId: "a" }, combate("c", "d")]);
    assert.deepEqual(capParaCombatir(caps(1), [j], "a"), { cap: 12, jornada: false });
    assert.deepEqual(capParaCombatir(caps(1), [j], "c"), { cap: 12, jornada: true });
  });
  test("pasado uno sin jornada detrás, a ese nivel y no al siguiente", () => {
    const j = jornada("J1", [{ ...combate("a", "b"), winnerId: "a" }]);
    assert.deepEqual(capParaCombatir(caps(2), [j], "a"), { cap: 16, jornada: false });
  });
  test("si debe una jornada de antes y ha seguido avanzando, manda la que debe", () => {
    assert.deepEqual(capParaCombatir(caps(2), [jornada("J1", [combate("a", "b")])], "a"), { cap: 12, jornada: true });
  });
  test("pasados todos, el último", () => {
    const j1 = jornada("J1", [{ ...combate("a", "b"), winnerId: "a" }]);
    const j2 = jornada("J2", [{ ...combate("a", "b"), winnerId: "b" }]);
    assert.deepEqual(capParaCombatir(caps(3), [j1, j2], "a"), { cap: 20, jornada: false });
  });
  test("sin level caps, ninguno", () => {
    assert.equal(capParaCombatir([], [], "a"), null);
  });
});
