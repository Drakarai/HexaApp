"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pestanas } from "@/components/pestanas";
import { Hoja } from "@/components/hoja";
import { Icono } from "@/components/icono";
import { COLOR_DE_TIPO } from "@/lib/colores-de-tipo";
import type { MovimientoParaVer } from "@/lib/movimientos";
import { tablaDeMtsDelCodeBin } from "@/lib/mts";
import { cx } from "@/lib/utils";
import { guardarMtsDeLaPartidaAction, guardarTablaDeLaRomAction, marcarMtAction } from "@/app/actions/mts";
import { DetalleDeMovimiento } from "../detalle-de-movimiento";

export type MtParaVer = {
  numero: number;
  etiqueta: string;
  latiene: boolean;
  /** Null si no se enseña: en un locke random, las que no tiene */
  movimiento: MovimientoParaVer | null;
};

type Filtro = "todas" | "tengo" | "faltan";

/**
 * La lista de MTs: en bloques de diez, como en la Mochila del juego, y cada
 * una con un disco del color de su tipo. Tocar una abre su movimiento con el
 * mismo detalle que la ficha de combate.
 */
export function TablaDeMts({
  participantId,
  mts,
  random,
  tablaDeLaRom,
  puedeTocar,
  leePartida,
}: {
  participantId: string;
  mts: MtParaVer[];
  random: boolean;
  tablaDeLaRom: boolean;
  puedeTocar: boolean;
  leePartida: boolean;
}) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [busqueda, setBusqueda] = useState("");
  const [abierta, setAbierta] = useState<number | null>(null);
  const [mensaje, setMensaje] = useState<{ ok?: string; error?: string } | null>(null);
  const [pendiente, empezar] = useTransition();
  const partida = useRef<HTMLInputElement>(null);
  const codeBin = useRef<HTMLInputElement>(null);

  const mtsNormales = mts.filter((m) => m.numero <= 100);
  const mos = mts.filter((m) => m.numero > 100);
  const tengo = mts.filter((m) => m.latiene).length;

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return mts.filter(
      (m) =>
        (filtro === "todas" || (filtro === "tengo") === m.latiene) &&
        (!q || m.etiqueta.toLowerCase().includes(q) || (m.movimiento?.nombre.toLowerCase().includes(q) ?? false)),
    );
  }, [mts, filtro, busqueda]);

  // En bloques de diez (MT01-MT10…); las MO, aparte
  const bloques = useMemo(() => {
    const porBloque = new Map<string, MtParaVer[]>();
    for (const m of visibles) {
      const clave = m.numero > 100 ? "MO" : `MT${String(Math.floor((m.numero - 1) / 10) * 10 + 1).padStart(2, "0")}`;
      porBloque.set(clave, [...(porBloque.get(clave) ?? []), m]);
    }
    return [...porBloque.entries()];
  }, [visibles]);

  function hacer(accion: () => Promise<{ ok?: string; error?: string }>) {
    setMensaje(null);
    empezar(async () => {
      const resultado = await accion();
      setMensaje(resultado.error ? { error: resultado.error } : resultado.ok ? { ok: resultado.ok } : null);
      if (!resultado.error) router.refresh();
    });
  }

  async function leerArchivo(archivo: File | undefined, que: "partida" | "rom") {
    if (!archivo) return;
    const bytes = new Uint8Array(await archivo.arrayBuffer());
    if (que === "partida") {
      let mtsDeLaPartida: number[] | undefined;
      try {
        // El lector de partidas pesa: solo se carga al usarlo
        const { leerPartidaOficial } = await import("@/lib/partida/oficial");
        mtsDeLaPartida = leerPartidaOficial(bytes).mts;
      } catch {
        setMensaje({ error: "Ese archivo no es una partida que se sepa leer." });
        return;
      }
      if (!mtsDeLaPartida) return setMensaje({ error: "En la partida de este juego no se saben leer las MTs: márcalas a mano." });
      hacer(() => guardarMtsDeLaPartidaAction(participantId, mtsDeLaPartida));
    } else {
      const tabla = tablaDeMtsDelCodeBin(bytes);
      if (!tabla) return setMensaje({ error: "No encuentro las MTs en ese archivo: tiene que ser el code.bin de tu ROM." });
      hacer(() => guardarTablaDeLaRomAction(participantId, tabla));
    }
  }

  const mt = abierta === null ? null : mts.find((m) => m.numero === abierta) ?? null;

  return (
    <div className="space-y-4">
      <section className="card flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tabular-nums text-white">{mtsNormales.filter((m) => m.latiene).length}</span>
            <span className="text-slate-400">de {mtsNormales.length} MTs</span>
            {mos.length ? (
              <span className="chip ml-1">
                {mos.filter((m) => m.latiene).length} de {mos.length} MO
              </span>
            ) : null}
          </p>
          <p className="mt-1 max-w-prose text-sm text-slate-400">
            {random
              ? tablaDeLaRom
                ? "Las MTs de tu ROM, que están randomizadas: las que no tienes salen como «?»."
                : "Es un locke random: falta la tabla de MTs de tu ROM para saber qué movimiento es cada una."
              : leePartida
                ? "Se ponen al día leyendo tu partida; también puedes marcarlas a mano."
                : "Márcalas a mano al conseguirlas: tocando una."}
          </p>
        </div>
        {puedeTocar ? (
          <div className="flex flex-wrap gap-2">
            {random ? (
              <button type="button" className={tablaDeLaRom ? "btn-ghost btn-sm" : "btn-primary btn-sm"} disabled={pendiente} onClick={() => codeBin.current?.click()}>
                <Icono emoji="💾" /> {tablaDeLaRom ? "Cambiar el code.bin" : "Cargar el code.bin de tu ROM"}
              </button>
            ) : null}
            {leePartida ? (
              <button type="button" className="btn-primary btn-sm" disabled={pendiente} onClick={() => partida.current?.click()}>
                <Icono emoji="📂" /> Leer la partida
              </button>
            ) : null}
            <input ref={partida} type="file" hidden onChange={(e) => (leerArchivo(e.target.files?.[0], "partida"), (e.target.value = ""))} />
            <input ref={codeBin} type="file" hidden onChange={(e) => (leerArchivo(e.target.files?.[0], "rom"), (e.target.value = ""))} />
          </div>
        ) : null}
        {mensaje ? (
          <p role="status" className={cx("w-full text-sm", mensaje.error ? "text-rose-300" : "text-emerald-300")}>
            {mensaje.error ?? mensaje.ok}
          </p>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pestanas<Filtro>
          etiqueta="Qué MTs ver"
          valor={filtro}
          onCambiar={setFiltro}
          opciones={[
            { valor: "todas", rotulo: "Todas", cuenta: mts.length },
            { valor: "tengo", rotulo: "Las tengo", cuenta: tengo },
            { valor: "faltan", rotulo: "Me faltan", cuenta: mts.length - tengo },
          ]}
        />
        <input
          type="search"
          className="input w-full sm:w-64"
          placeholder="Buscar movimiento o MT…"
          aria-label="Buscar movimiento o MT"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
      </div>

      {bloques.length ? (
        bloques.map(([clave, lista]) => (
          <section key={clave} aria-label={clave === "MO" ? "MO" : `${lista[0].etiqueta} en adelante`}>
            <h2 className="antetitulo mb-2">
              {clave === "MO" ? "Máquinas ocultas" : `${clave} – MT${String(Number(clave.slice(2)) + 9).padStart(2, "0")}`}
            </h2>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {lista.map((m) => (
                <li key={m.numero}>
                  <CasillaDeMt mt={m} onAbrir={() => setAbierta(m.numero)} />
                </li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p className="muted text-sm">Ninguna MT con eso.</p>
      )}

      {mt ? (
        <Hoja onCerrar={() => setAbierta(null)} etiqueta={mt.etiqueta} className="p-5">
          <div className="flex items-center gap-3">
            <Disco color={mt.movimiento?.tipo ? COLOR_DE_TIPO[mt.movimiento.tipo.slug] : null} grande />
            <div>
              <p className="rotulo">
                {mt.etiqueta} · {mt.latiene ? "la tienes" : "te falta"}
              </p>
              <h2 className="section-title">{mt.movimiento?.nombre ?? "? ? ?"}</h2>
            </div>
          </div>
          {mt.movimiento ? (
            <DetalleDeMovimiento movimiento={mt.movimiento} />
          ) : (
            <p className="mt-3 text-sm text-slate-400">
              {random && !tablaDeLaRom
                ? "Sin la tabla de MTs de tu ROM no se sabe qué movimiento es."
                : "En un locke random no se enseña qué movimiento es hasta que la consigas."}
            </p>
          )}
          {puedeTocar ? (
            <button
              type="button"
              className={cx("mt-4 w-full", mt.latiene ? "btn-ghost" : "btn-primary")}
              disabled={pendiente}
              onClick={() => hacer(async () => ({ ...(await marcarMtAction(participantId, mt.numero, !mt.latiene)) }))}
            >
              {mt.latiene ? "No la tengo" : "La tengo"}
            </button>
          ) : null}
        </Hoja>
      ) : null}
    </div>
  );
}

function CasillaDeMt({ mt, onAbrir }: { mt: MtParaVer; onAbrir: () => void }) {
  const color = mt.movimiento?.tipo ? COLOR_DE_TIPO[mt.movimiento.tipo.slug] : null;
  return (
    <button
      type="button"
      onClick={onAbrir}
      className={cx(
        "flex w-full min-w-0 items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition hover:border-brand-500/50",
        mt.latiene ? "border-white/10 bg-white/[0.04]" : "border-dashed border-white/10 bg-transparent",
      )}
    >
      <Disco color={color} apagado={!mt.latiene} />
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold tracking-wide text-slate-400">{mt.etiqueta}</span>
        <span className={cx("block truncate text-sm", mt.latiene ? "font-medium text-slate-100" : "text-slate-500")}>
          {mt.movimiento?.nombre ?? "? ? ?"}
        </span>
      </span>
    </button>
  );
}

/** El disco de la MT, del color de su tipo como en el juego; sin tipo conocido, con una interrogación */
function Disco({ color, apagado = false, grande = false }: { color: string | null; apagado?: boolean; grande?: boolean }) {
  const tam = grande ? "size-10" : "size-8";
  if (!color) {
    return (
      <span aria-hidden className={cx(tam, "grid shrink-0 place-items-center rounded-full bg-white/[0.06] font-bold text-slate-500 ring-1 ring-inset ring-white/10")}>
        ?
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cx(tam, "relative grid shrink-0 place-items-center rounded-full shadow-inner", apagado && "opacity-40 saturate-50")}
      style={{ background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,.5), transparent 35%), ${color}` }}
    >
      <span className="size-2 rounded-full bg-black/70" />
    </span>
  );
}
