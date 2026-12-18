import { CRECIMIENTO, descifrar16, desordenar, experienciaDelNivel, nivelPorExperiencia, textoUtf16, u16, u32 } from "./comun";
import { leerPk67 } from "./gen67";
import type { PokemonOficial } from "./comun";

/**
 * **La ficha entera de un pokémon de 6ª o 7ª**, para la GTS: lo que el lector
 * de partidas no saca porque la app no lo apunta (nivel, sexo, IV, EV,
 * entrenador original, Poké Ball). Se lee de los bytes de su hueco tal cual
 * están en la partida, y **lo lee el servidor**: el navegador solo recorta el
 * hueco, así lo que se enseña en la GTS sale del pokémon y no de lo que diga
 * quien lo sube.
 *
 * Posiciones de PKHeX (`PK7`), como el resto de lectores; el código es nuestro.
 */

export { CRECIMIENTO, experienciaDelNivel, nivelPorExperiencia };

/** Las Poké Ball por su número en la 7ª */
const BALLS = [
  null, "Master Ball", "Ultra Ball", "Super Ball", "Poké Ball", "Safari Ball", "Malla Ball", "Buceo Ball",
  "Nido Ball", "Acopio Ball", "Turno Ball", "Lujo Ball", "Honor Ball", "Gloria Ball", "Sanaball", "Rápida Ball",
  "Ocaso Ball", "Veloz Ball", "Nivel Ball", "Cebo Ball", "Peso Ball", "Amor Ball", "Amigo Ball", "Luna Ball",
  "Competi Ball", "Ensueño Ball", "Ente Ball",
];

export type FichaCompleta67 = {
  pokemon: PokemonOficial;
  nivel: number | null;
  sexo: "M" | "F" | null;
  /** PS, Ataque, Defensa, Ataque especial, Defensa especial y Velocidad */
  ivs: number[];
  evs: number[];
  entrenador: { nombre: string; id: number };
  ball: string | null;
  /** Lo que lo distingue de cualquier otro: para encontrarlo luego en la partida */
  ec: number;
  pid: number;
};

/**
 * Lee un pokémon de los bytes cifrados de su hueco: 0x104 si es del equipo y
 * 0xE8 si es de la caja. Null si no es un pokémon (hueco vacío, huevo, basura).
 */
export function fichaCompleta67(bytes: Uint8Array, generacion: 6 | 7, conMod: boolean): FichaCompleta67 | null {
  if (bytes.length !== 0xe8 && bytes.length !== 0x104) return null;
  const pokemon = leerPk67(bytes, 0, generacion, { lugar: "caja", caja: 0, hueco: 0 }, conMod);
  if (!pokemon) return null;
  const ec = u32(bytes, 0);
  const pk = bytes.slice();
  descifrar16(pk, 8, 0xe8, ec);
  desordenar(pk, 8, 56, (ec >>> 13) & 31);
  let nivel: number | null = null;
  if (pk.length === 0x104) {
    // La parte del equipo va cifrada aparte, con la misma semilla desde el principio
    descifrar16(pk, 0xe8, 0x104, ec);
    nivel = pk[0xec] >= 1 && pk[0xec] <= 100 ? pk[0xec] : null;
  }
  nivel ??= nivelPorExperiencia(pokemon.especie, u32(pk, 0x10));
  const genero = (pk[0x1d] >>> 1) & 3;
  const ivs = u32(pk, 0x74);
  // En la partida van PS, Ataque, Defensa, Velocidad, At. Esp. y Def. Esp.
  const enOrden = (v: number[]) => [v[0], v[1], v[2], v[4], v[5], v[3]];
  const sid = u16(pk, 0x0e);
  const tid = u16(pk, 0x0c);
  return {
    pokemon,
    nivel,
    sexo: genero === 0 ? "M" : genero === 1 ? "F" : null,
    ivs: enOrden([0, 1, 2, 3, 4, 5].map((i) => (ivs >>> (5 * i)) & 31)),
    evs: enOrden([0, 1, 2, 3, 4, 5].map((i) => pk[0x1e + i])),
    entrenador: {
      nombre: textoUtf16(pk, 0xb0, 0x1a),
      // En la 7ª el número que sale en la ficha es el de seis cifras
      id: generacion === 7 ? ((tid | (sid << 16)) >>> 0) % 1000000 : tid,
    },
    ball: BALLS[pk[0xdc]] ?? null,
    ec,
    pid: u32(pk, 0x18),
  };
}
