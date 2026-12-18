import "server-only";
import webpush from "web-push";
import { prisma } from "@/lib/db";

/**
 * **Avisos al móvil** (notificaciones push), de momento **solo de la GTS**:
 * que te han ofrecido algo por lo que pusiste, y qué pasó con lo que
 * ofreciste tú. El usuario lo pidió así, sin avisos de nada más.
 *
 * Van firmados con un par de claves (VAPID). La pública se da al navegador al
 * suscribirse; **la privada no está en el repositorio**: va en la variable
 * `AVISOS_CLAVE_PRIVADA` de Vercel, como la de las partidas, y la pública en
 * `AVISOS_CLAVE_PUBLICA`. Sin ellas, los avisos no existen: ni se ofrecen ni
 * se mandan, y lo demás sigue igual. Diagnóstico dice si están.
 *
 * Mandar un aviso **nunca rompe** lo que lo provoca: si falla, se calla.
 */

const publica = () => process.env.AVISOS_CLAVE_PUBLICA?.trim() || null;
const privada = () => process.env.AVISOS_CLAVE_PRIVADA?.trim() || null;

/** La clave que necesita el navegador para suscribirse; null si los avisos no están montados */
export function clavePublicaDeAvisos(): string | null {
  return publica() && privada() ? publica() : null;
}

export function estadoDeLosAvisos(): "falta" | "mal" | "bien" {
  if (!publica() || !privada()) return "falta";
  try {
    webpush.setVapidDetails("mailto:avisos@hexaapp.invalid", publica()!, privada()!);
    return "bien";
  } catch {
    return "mal";
  }
}

export type Aviso = {
  titulo: string;
  cuerpo: string;
  /** A dónde lleva tocarlo */
  url: string;
  /** Dos avisos con la misma etiqueta se pisan en vez de apilarse */
  etiqueta?: string;
};

/** Manda un aviso a todos los dispositivos de esas cuentas. No lanza nunca */
export async function avisar(userIds: (string | null | undefined)[], aviso: Aviso) {
  try {
    const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
    if (!ids.length || estadoDeLosAvisos() !== "bien") return;
    const suscripciones = await prisma.suscripcionDeAvisos.findMany({ where: { userId: { in: ids } } });
    const caducadas: string[] = [];
    await Promise.all(
      suscripciones.map(async (s) => {
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
            JSON.stringify(aviso),
            // Un día: un intercambio de ayer ya no es noticia
            { TTL: 60 * 60 * 24, urgency: "normal", timeout: 8000 },
          );
        } catch (error) {
          // 404 o 410: ese dispositivo ya no existe (app desinstalada, permiso quitado)
          const estado = (error as { statusCode?: number })?.statusCode;
          if (estado === 404 || estado === 410) caducadas.push(s.id);
        }
      }),
    );
    if (caducadas.length) await prisma.suscripcionDeAvisos.deleteMany({ where: { id: { in: caducadas } } });
  } catch {
    // Sin aviso, pero el intercambio se hizo
  }
}
