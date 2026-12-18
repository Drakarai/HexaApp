"use server";

import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { clavePublicaDeAvisos } from "@/lib/avisos-push";

/**
 * Apuntar y borrar **este dispositivo** para los avisos al móvil (ver
 * lib/avisos-push.ts). Cada uno toca solo lo suyo: la suscripción se guarda a
 * nombre de quien tiene la sesión, y se borra solo si es suya.
 */

type Resultado = { error?: string; ok?: true };

/** Solo direcciones https de un servicio de avisos, para no mandar nada a cualquier sitio */
function direccionValida(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && endpoint.length <= 1000;
  } catch {
    return false;
  }
}

export async function activarAvisosAction(entrada: {
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<Resultado> {
  const user = await requireUser();
  if (!clavePublicaDeAvisos()) return { error: "Los avisos no están montados todavía." };
  const endpoint = String(entrada?.endpoint ?? "");
  const p256dh = String(entrada?.p256dh ?? "");
  const auth = String(entrada?.auth ?? "");
  const clave = /^[A-Za-z0-9_-]{10,200}$/;
  if (!direccionValida(endpoint) || !clave.test(p256dh) || !clave.test(auth)) {
    return { error: "El navegador no ha dado una suscripción válida." };
  }
  // Si este dispositivo estaba a nombre de otra cuenta (móvil compartido), pasa a esta
  await prisma.suscripcionDeAvisos.upsert({
    where: { endpoint },
    create: { userId: user.id, endpoint, p256dh, auth },
    update: { userId: user.id, p256dh, auth },
  });
  return { ok: true };
}

export async function quitarAvisosAction(endpoint: string): Promise<Resultado> {
  const user = await requireUser();
  await prisma.suscripcionDeAvisos.deleteMany({ where: { endpoint: String(endpoint ?? ""), userId: user.id } });
  return { ok: true };
}
