import tablas from "./mts.json";
import { grupoDePlantillaDeJuego } from "./juegos";

/**
 * Las MTs (y MOs) de un locke, para la pestaña MTs de Equipo y PC.
 *
 * - **Qué movimiento es cada una**: en un locke normal, la tabla de su juego
 *   (`mts.json`, de PokéAPI: `scripts/mts.py`). En uno random, la de la ROM de
 *   cada jugador, que se saca de su code.bin (`tablaDeMtsDelCodeBin`): cada
 *   ROM randomiza las suyas.
 * - **Cuáles tiene**: por número, como PokéAPI: la MT05 es el 5 y las MO van
 *   del 101 en adelante (MO01 = 101). Salen de la partida o se marcan a mano.
 *
 * En un locke random, las que no tiene no enseñan su movimiento: sería
 * destripar qué hay en cada sitio.
 */

export type EntradaDeMt = { numero: number; etiqueta: string; slug: string };

const TABLAS = tablas as unknown as Record<string, [string, string][]>;

export const numeroDeEtiqueta = (etiqueta: string) =>
  etiqueta.startsWith("MO") ? 100 + Number(etiqueta.slice(2)) : Number(etiqueta.slice(2));

export const etiquetaDeNumero = (numero: number) =>
  numero > 100 ? `MO${String(numero - 100).padStart(2, "0")}` : `MT${String(numero).padStart(2, "0")}`;

/** Las MTs del juego del locke, o null si no hay tabla (un fangame o un juego sin elegir) */
export function mtsDelJuego(gameId: string | null | undefined): EntradaDeMt[] | null {
  const grupo = grupoDePlantillaDeJuego(gameId);
  const tabla = grupo ? TABLAS[grupo.id] : undefined;
  if (!tabla) return null;
  return tabla.map(([etiqueta, slug]) => ({ numero: numeroDeEtiqueta(etiqueta), etiqueta, slug }));
}

/** La tabla de una ROM randomizada puesta sobre la del juego: mismos números, otros movimientos */
export function mtsDeLaRom(delJuego: EntradaDeMt[], deLaRom: string[]): EntradaDeMt[] {
  return delJuego.map((mt) => (mt.numero <= deLaRom.length && deLaRom[mt.numero - 1] ? { ...mt, slug: deLaRom[mt.numero - 1] } : mt));
}

/** Si el locke es random, por su modalidad (la misma prueba que el Intercambio Prodigioso) */
export const esLockeRandom = (modalidad: string | null | undefined) => /random/i.test(modalidad ?? "");

/**
 * En la 7ª, el objeto de cada MT: MT01-MT92 son los objetos 328-419, y las
 * ocho últimas, que llegaron después, van sueltas (618-620 y 690-694).
 */
const OBJETOS_TARDIOS_7: Record<number, number> = { 618: 93, 619: 94, 620: 95, 690: 96, 691: 97, 692: 98, 693: 99, 694: 100 };

export function mtDelObjetoGen7(objeto: number): number | null {
  if (objeto >= 328 && objeto <= 419) return objeto - 327;
  return OBJETOS_TARDIOS_7[objeto] ?? null;
}

/**
 * La tabla de MTs de un code.bin de Sol/Luna o Ultrasol/Ultraluna: los números
 * de movimiento de la MT01 a la MT100. Se busca por la lista de **objetos** de
 * las MTs (328, 329, 330…), que no cambia al randomizar; los movimientos van
 * 0x1FA bytes detrás (como en pk3DS, `TMTable`). Buscarla por los movimientos,
 * como hace pk3DS, falla justo en las ROMs randomizadas.
 * Null si no está una sola vez, que es señal de que el archivo no es ese.
 */
export function tablaDeMtsDelCodeBin(bytes: Uint8Array): number[] | null {
  const u16 = (p: number) => bytes[p] | (bytes[p + 1] << 8);
  const encaja = (p: number) => {
    for (let k = 0; k < 12; k++) if (u16(p + k * 2) !== 328 + k) return false;
    return true;
  };
  let donde = -1;
  for (let p = 0; p + 0x1fa + 200 <= bytes.length; p += 2) {
    if (bytes[p] !== 0x48 || bytes[p + 1] !== 0x01 || !encaja(p)) continue;
    if (donde >= 0) return null;
    donde = p;
  }
  if (donde < 0) return null;
  // Las 100 de objetos tienen que ser las de la 7ª, y los movimientos, números con sentido
  for (let i = 0; i < 100; i++) if (mtDelObjetoGen7(u16(donde + i * 2)) !== i + 1) return null;
  const movimientos = Array.from({ length: 100 }, (_, i) => u16(donde + 0x1fa + i * 2));
  return movimientos.every((m) => m > 0 && m < 2000) ? movimientos : null;
}
