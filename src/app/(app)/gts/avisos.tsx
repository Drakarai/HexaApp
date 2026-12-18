"use client";

import { useEffect, useState } from "react";
import { Icono } from "@/components/icono";
import { activarAvisosAction, quitarAvisosAction } from "@/app/actions/avisos";

/**
 * El interruptor de los **avisos al móvil** de la GTS, por dispositivo: cada
 * móvil u ordenador se apunta por su cuenta, que es como funcionan las
 * notificaciones del navegador. Solo sale si el servidor tiene las claves
 * (`clave`) y el navegador sabe hacerlo; en un iPhone hace falta tener la app
 * instalada en la pantalla de inicio, y se dice.
 *
 * Lo que se manda y cuándo, en lib/avisos-push.ts y actions/gts.ts.
 */

/** La clave pública llega en base64 de URL; el navegador la quiere en bytes */
function enBytes(base64: string) {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4);
  const bruto = atob((base64 + relleno).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bruto, (c) => c.charCodeAt(0));
}

type Estado = "mirando" | "no-se-puede" | "instalar" | "apagados" | "encendidos" | "bloqueados";

export function AvisosDeLaGts({ clave }: { clave: string }) {
  const [estado, setEstado] = useState<Estado>("mirando");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        // En el iPhone solo existen con la app instalada en la pantalla de inicio
        const esIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
        return vivo && setEstado(esIos ? "instalar" : "no-se-puede");
      }
      if (Notification.permission === "denied") return vivo && setEstado("bloqueados");
      const registro = await navigator.serviceWorker.getRegistration();
      const suscripcion = await registro?.pushManager.getSubscription();
      if (vivo) setEstado(suscripcion ? "encendidos" : "apagados");
    })().catch(() => vivo && setEstado("no-se-puede"));
    return () => {
      vivo = false;
    };
  }, []);

  async function activar() {
    setOcupado(true);
    setError(null);
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") {
        setEstado(permiso === "denied" ? "bloqueados" : "apagados");
        return;
      }
      const registro = await navigator.serviceWorker.ready;
      const suscripcion =
        (await registro.pushManager.getSubscription()) ??
        (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: enBytes(clave) }));
      const datos = suscripcion.toJSON();
      const r = await activarAvisosAction({
        endpoint: suscripcion.endpoint,
        p256dh: datos.keys?.p256dh ?? "",
        auth: datos.keys?.auth ?? "",
      });
      if (r.error) {
        await suscripcion.unsubscribe().catch(() => {});
        setError(r.error);
        return;
      }
      setEstado("encendidos");
    } catch {
      setError("No se han podido activar. Prueba otra vez con conexión.");
    } finally {
      setOcupado(false);
    }
  }

  async function quitar() {
    setOcupado(true);
    setError(null);
    try {
      const registro = await navigator.serviceWorker.getRegistration();
      const suscripcion = await registro?.pushManager.getSubscription();
      if (suscripcion) {
        await quitarAvisosAction(suscripcion.endpoint);
        await suscripcion.unsubscribe();
      }
      setEstado("apagados");
    } catch {
      setError("No se han podido quitar. Prueba otra vez con conexión.");
    } finally {
      setOcupado(false);
    }
  }

  if (estado === "mirando" || estado === "no-se-puede") return null;

  const texto: Record<Exclude<Estado, "mirando" | "no-se-puede">, string> = {
    apagados: "Entérate en el móvil cuando te ofrezcan algo o resuelvan tu oferta.",
    encendidos:
      "Este dispositivo te avisa de las ofertas y de lo que pase con las tuyas. Vibra; si además suena, el sonido se quita en los ajustes de notificaciones del móvil.",
    bloqueados: "Las notificaciones de HexaApp están bloqueadas en este dispositivo: se permiten en sus ajustes.",
    instalar: "En el iPhone, los avisos piden tener la app en la pantalla de inicio: Compartir → Añadir a pantalla de inicio.",
  };

  return (
    <div className="card mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3" data-avisos-gts={estado}>
      <Icono emoji="🔔" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">Avisos de intercambio</p>
        <p className="text-xs text-slate-400">{error ?? texto[estado]}</p>
      </div>
      {estado === "apagados" ? (
        <button type="button" className="btn-primary btn-sm" onClick={activar} disabled={ocupado}>
          {ocupado ? "Activando…" : "Activar"}
        </button>
      ) : estado === "encendidos" ? (
        <button type="button" className="btn-ghost btn-sm" onClick={quitar} disabled={ocupado}>
          {ocupado ? "Quitando…" : "Quitar"}
        </button>
      ) : null}
    </div>
  );
}
