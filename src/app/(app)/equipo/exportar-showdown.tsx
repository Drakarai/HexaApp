"use client";

import { useEffect, useState } from "react";
import { Hoja } from "@/components/hoja";
import { Icono } from "@/components/icono";
import type { PokemonDelTablero } from "@/lib/soul-link";
import type { PokemonParaShowdown } from "@/lib/showdown";

/**
 * **Exportar a Showdown**: el equipo del Equipo y PC en el formato de «Export»
 * de Showdown, para pegarlo en su Teambuilder («Import from text») y probar
 * el combate sin teclear nada. Es lo contrario de pegar un equipo de Showdown
 * en una jornada (ver lib/showdown.ts).
 *
 * Sale al nivel del **último level cap que ha superado** quien lo lleva, que
 * es a lo que se juegan los combates: todos a ese nivel, también los que en la
 * partida van por debajo. Se puede cambiar o dejar en blanco.
 *
 * **Si debe una jornada, no deja exportar a uno que se pase de ese nivel** en
 * la partida (el nivel es el de la última lectura, `Capture.nivel`): hay que
 * cambiarlo por otro. Lo pidió el usuario: al 16 con uno al 17, ese 17 ya ha
 * podido aprender o evolucionar lo que a 16 no tendría. Fuera de una jornada
 * es solo un aviso. De quien no se sabe el nivel (no se ha leído la partida,
 * o se apuntó a mano) no se puede decir nada, y se avisa.
 *
 * El escritor se carga al abrirlo (con `import()`): lleva los nombres de
 * todas las especies, movimientos y habilidades, y la caja no los necesita
 * para nada más.
 */

/** A qué nivel combate ahora y si es por una jornada que debe (ver `capParaCombatir`) */
export type NivelDeCombate = { cap: number; jornada: boolean };

const nombreDe = (p: PokemonDelTablero) => p.nickname ?? p.species;

/** Los del equipo que en la partida están por encima del nivel al que se combate */
export function porEncimaDelCap(equipo: PokemonDelTablero[], nivel: NivelDeCombate | null) {
  return nivel ? equipo.filter((p) => p.nivel !== null && p.nivel > nivel.cap) : [];
}

const enFila = (lista: PokemonDelTablero[]) =>
  new Intl.ListFormat("es", { type: "conjunction" }).format(lista.map((p) => `${nombreDe(p)} (nv. ${p.nivel})`));

const TEAMBUILDER = "https://play.pokemonshowdown.com/teambuilder";

/** Lo que pide el escritor, sacado de lo que ya tiene el tablero */
export function paraShowdown(pokemon: PokemonDelTablero): PokemonParaShowdown {
  return {
    pokemonId: pokemon.pokemonId,
    especie: pokemon.species,
    mote: pokemon.nickname,
    shiny: pokemon.shiny,
    objeto: pokemon.combate.objeto?.slug ?? null,
    // La de siempre: con la piedra puesta, Showdown ya le pone la de la mega
    habilidad: pokemon.combate.habilidades.normal,
    naturaleza: pokemon.combate.naturaleza?.slug ?? null,
    movimientos: pokemon.combate.movimientos.map((m) => m.slug),
  };
}

async function escribir(equipo: PokemonParaShowdown[], opciones: { nivel: number | null; conMotes: boolean }) {
  const { escribirShowdown } = await import("@/lib/showdown");
  return escribirShowdown(equipo, opciones);
}

async function alPortapapeles(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // Sin permiso para el portapapeles: el texto está a la vista para copiarlo a mano
    return false;
  }
}

/** El botón de encima del equipo y su hoja */
export function ExportarEquipo({ equipo, nivel }: { equipo: PokemonDelTablero[]; nivel: NivelDeCombate | null }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn-ghost btn-sm ml-auto px-2"
        onClick={() => setAbierta(true)}
        title="El equipo en el formato de Showdown, para probar combates"
      >
        <Icono emoji="📤" />
        <span className="text-xs">Exportar a Showdown</span>
      </button>
      {abierta ? <HojaDeExportar equipo={equipo} combate={nivel} onCerrar={() => setAbierta(false)} /> : null}
    </>
  );
}

function HojaDeExportar({
  equipo,
  combate,
  onCerrar,
}: {
  equipo: PokemonDelTablero[];
  combate: NivelDeCombate | null;
  onCerrar: () => void;
}) {
  const nivelDelCap = combate?.cap ?? null;
  const pasados = porEncimaDelCap(equipo, combate);
  // En una jornada, uno por encima del nivel la para; fuera, solo se avisa
  const negado = Boolean(combate?.jornada) && pasados.length > 0;
  const sinNivel = combate?.jornada ? equipo.filter((p) => p.nivel === null) : [];

  return (
    <Hoja onCerrar={onCerrar} className="p-5 pt-3" ancho="max-w-lg" etiqueta="Exportar a Showdown">
      <div className="mb-3 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="font-[Barlow_Condensed] text-2xl font-bold uppercase leading-tight tracking-wide text-white">
            Exportar a Showdown
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Cópialo y en el Teambuilder: <span className="text-slate-300">New Team → Import from text</span>.
          </p>
        </div>
        <button type="button" onClick={onCerrar} className="btn-ghost btn-sm px-2" aria-label="Cerrar">
          ✕
        </button>
      </div>

      {negado ? (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-100" data-exportar-negado>
          <p className="font-semibold">Así no se puede exportar.</p>
          <p className="mt-1 text-red-100/90">
            Debes una jornada al nivel {nivelDelCap} y {enFila(pasados)} {pasados.length === 1 ? "se pasa" : "se pasan"}.
            {pasados.length === 1 ? " Cámbialo" : " Cámbialos"} por {pasados.length === 1 ? "otro" : "otros"} de la caja y
            vuelve a exportar.
          </p>
          <p className="mt-2 text-xs text-red-100/70">
            El nivel es el de la última vez que leíste la partida: si ya no es ese, léela otra vez.
          </p>
        </div>
      ) : (
        <CuerpoDeExportar
          equipo={equipo}
          nivelDelCap={nivelDelCap}
          aviso={
            pasados.length
              ? `${enFila(pasados)} ${pasados.length === 1 ? "está" : "están"} por encima de tu level cap (${nivelDelCap}). Fuera de una jornada no pasa nada: ${pasados.length === 1 ? "sale" : "salen"} al ${nivelDelCap} igualmente.`
              : sinNivel.length
                ? `No sé el nivel de ${new Intl.ListFormat("es", { type: "conjunction" }).format(sinNivel.map(nombreDe))}: lee la partida para comprobar que no ${sinNivel.length === 1 ? "se pasa" : "se pasan"} del ${nivelDelCap}.`
                : null
          }
        />
      )}
    </Hoja>
  );
}

/** El texto con sus opciones; aparte, para que no exista si la exportación está negada */
function CuerpoDeExportar({
  equipo,
  nivelDelCap,
  aviso,
}: {
  equipo: PokemonDelTablero[];
  nivelDelCap: number | null;
  aviso: string | null;
}) {
  const [nivel, setNivel] = useState(nivelDelCap ? String(nivelDelCap) : "");
  const [conMotes, setConMotes] = useState(true);
  const [texto, setTexto] = useState("");
  const [copiado, setCopiado] = useState(false);

  const numero = Number(nivel);
  const nivelValido = nivel !== "" && Number.isInteger(numero) && numero >= 1 && numero <= 100 ? numero : null;

  useEffect(() => {
    let vigente = true;
    escribir(equipo.map(paraShowdown), { nivel: nivelValido, conMotes }).then((t) => vigente && setTexto(t));
    return () => {
      vigente = false;
    };
  }, [equipo, nivelValido, conMotes]);

  async function copiar() {
    if (!texto || !(await alPortapapeles(texto))) return;
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  const sinFicha = equipo.filter((p) => !p.combate.movimientos.length).length;

  return (
    <>
      {aviso ? (
        <p className="mb-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-100" data-exportar-aviso>
          {aviso}
        </p>
      ) : null}
      <div className="mb-3 flex flex-wrap items-end gap-x-4 gap-y-2">
        <label className="text-xs text-slate-400">
          Nivel
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            value={nivel}
            onChange={(evento) => setNivel(evento.target.value)}
            placeholder="—"
            className="input mt-1 block h-9 w-20 text-sm"
          />
        </label>
        <p className="mb-2 text-xs text-slate-500">
          {nivelDelCap
            ? nivel === String(nivelDelCap)
              ? "El del último level cap que has pasado."
              : nivelValido
                ? `Tu level cap es ${nivelDelCap}.`
                : "Sin nivel: Showdown pone el del formato."
            : nivelValido
              ? null
              : "Sin nivel: Showdown pone el del formato."}
        </p>
        <label className="mb-2 ml-auto flex items-center gap-2 text-xs text-slate-300">
          <input type="checkbox" checked={conMotes} onChange={(evento) => setConMotes(evento.target.checked)} />
          Con motes
        </label>
      </div>

      <textarea
        readOnly
        value={texto}
        rows={14}
        onFocus={(evento) => evento.currentTarget.select()}
        aria-label="El equipo en formato de Showdown"
        className="input block w-full resize-none font-mono text-xs leading-relaxed"
      />

      {sinFicha ? (
        <p className="mt-2 text-xs text-slate-500">
          {sinFicha === 1 ? "Uno no tiene" : `${sinFicha} no tienen`} movimientos apuntados: sale solo la especie.
          Se apuntan en su ficha, en la pestaña Combate.
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary btn-sm" onClick={copiar} disabled={!texto}>
          <Icono emoji="📋" /> {copiado ? "Copiado" : "Copiar"}
        </button>
        <a href={TEAMBUILDER} target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">
          Abrir Showdown ↗
        </a>
      </div>
    </>
  );
}

/** En la ficha de uno: copiarlo solo, al nivel del cap, sin abrir nada más */
export function CopiarParaShowdown({ pokemon, nivel }: { pokemon: PokemonDelTablero; nivel: NivelDeCombate | null }) {
  const [copiado, setCopiado] = useState(false);
  // Como al exportar el equipo: debiendo una jornada, uno que se pasa de nivel no sale
  const negado = Boolean(nivel?.jornada) && porEncimaDelCap([pokemon], nivel).length > 0;
  async function copiar() {
    const texto = await escribir([paraShowdown(pokemon)], { nivel: nivel?.cap ?? null, conMotes: true });
    if (!(await alPortapapeles(texto))) return;
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }
  return (
    <button
      type="button"
      className="btn-ghost btn-sm"
      onClick={copiar}
      disabled={negado}
      title={
        negado
          ? `Está al nivel ${pokemon.nivel} y debes una jornada al ${nivel?.cap}: no puede jugarla`
          : "Copiarlo en el formato de Showdown"
      }
    >
      {negado ? `Se pasa del ${nivel?.cap}` : copiado ? "Copiado" : "Copiar para Showdown"}
    </button>
  );
}
