"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icono } from "@/components/icono";
import { tablaDeMtsDelCodeBin } from "@/lib/mts";
import { cx } from "@/lib/utils";
import { guardarTablaDeJugadorAction } from "@/app/actions/mts";

/**
 * Cargar la tabla de MTs de la ROM de un jugador, en un locke random de la 7ª:
 * la organización tiene los code.bin de todos y así nadie más tiene que hacer
 * nada. Vale el code.bin entero o el archivo pequeño con solo la tabla. Se lee
 * en el navegador y al servidor van los 100 números.
 */
export function TablaDeMtsDeJugador({
  participantId,
  nombre,
  cargada,
}: {
  participantId: string;
  nombre: string;
  cargada: boolean;
}) {
  const router = useRouter();
  const archivo = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState<{ ok?: string; error?: string } | null>(null);
  const [pendiente, empezar] = useTransition();

  async function leer(f: File | undefined) {
    if (!f) return;
    const tabla = tablaDeMtsDelCodeBin(new Uint8Array(await f.arrayBuffer()));
    if (!tabla) return setMensaje({ error: "No encuentro las MTs en ese archivo: tiene que ser el code.bin de su ROM." });
    setMensaje(null);
    empezar(async () => {
      const r = await guardarTablaDeJugadorAction(participantId, tabla);
      setMensaje(r);
      if (!r.error) router.refresh();
    });
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <span className={cx("chip", cargada ? "text-emerald-300" : "text-slate-400")}>
        <Icono emoji={cargada ? "✅" : "💿"} /> MTs de su ROM: {cargada ? "cargadas" : "sin cargar"}
      </span>
      <button
        type="button"
        className="btn-ghost btn-sm"
        disabled={pendiente}
        onClick={() => archivo.current?.click()}
        title={`El code.bin de la ROM de ${nombre}, o su archivo de MTs`}
      >
        {cargada ? "Cambiar" : "Cargar"}
      </button>
      <input ref={archivo} type="file" hidden onChange={(e) => (leer(e.target.files?.[0]), (e.target.value = ""))} />
      {mensaje ? (
        <span role="status" className={mensaje.error ? "text-rose-300" : "text-emerald-300"}>
          {mensaje.error ?? mensaje.ok}
        </span>
      ) : null}
    </div>
  );
}
