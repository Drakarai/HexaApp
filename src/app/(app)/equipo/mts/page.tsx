import { requireUser, esCreador } from "@/lib/auth";
import { getActiveCompetition, getMyParticipant, soloLectura, canManageCompetition } from "@/lib/competition";
import { generacionDelJuego } from "@/lib/juegos";
import { movimientoParaVer } from "@/lib/movimientos";
import { mtsDelJuego, mtsDeLaRom, esLockeRandom } from "@/lib/mts";
import { formatoDePartida } from "@/lib/partida/formato";
import { PageHeader } from "@/components/page-header";
import { NoCompetition } from "@/components/no-competition";
import { EmptyState } from "@/components/ui";
import { PestanasDeEquipo } from "../pestanas-de-equipo";
import { TablaDeMts, type MtParaVer } from "./tabla-de-mts";

export const metadata = { title: "MTs · Equipo y PC" };

/**
 * Las MTs del locke: cuáles tiene cada uno y qué movimiento es cada una. Es de
 * cada uno, como el equipo: solo se ve la tuya.
 *
 * En un locke random, el movimiento de las que **no tienes** no llega ni al
 * navegador: se decide aquí, en el servidor, para que no se pueda mirar.
 */
export default async function MtsPage() {
  const user = await requireUser();
  const competition = await getActiveCompetition();
  if (!competition) return <NoCompetition canCreate={esCreador(user)} />;

  const [yo, gestiona] = await Promise.all([
    getMyParticipant(competition.id, user.id),
    canManageCompetition(competition.id, user),
  ]);
  const delJuego = competition.juegoNoOficial ? null : mtsDelJuego(competition.gameId);
  const cabecera = (
    <>
      <PageHeader title="Equipo y PC" subtitle="Tus MTs: las que tienes y las que te faltan. Son solo tuyas, como la caja." />
      <PestanasDeEquipo activa="mts" />
    </>
  );

  if (!yo) {
    return (
      <>
        {cabecera}
        <EmptyState dibujo="caja" title="No juegas este locke" hint="Las MTs son de cada jugador: aquí verías las tuyas." />
      </>
    );
  }
  if (!delJuego) {
    return (
      <>
        {cabecera}
        <EmptyState
          title="En este locke no hay lista de MTs"
          hint="Sale sola en los juegos oficiales; en un fangame, cada uno tiene las suyas."
        />
      </>
    );
  }

  const random = esLockeRandom(competition.modality);
  const tablaDeLaRom = random && yo.mtsDeLaRom.length > 0;
  // En un random sin la tabla de su ROM, la del juego no vale: no se sabe qué es cada una
  const tabla = tablaDeLaRom ? mtsDeLaRom(delJuego, yo.mtsDeLaRom) : delJuego;
  const generacion = generacionDelJuego(competition.gameId) ?? 7;
  const tiene = new Set(yo.mtsConseguidas);
  const mts: MtParaVer[] = tabla.map((mt) => {
    const seVe = random ? tablaDeLaRom && tiene.has(mt.numero) : true;
    return {
      numero: mt.numero,
      etiqueta: mt.etiqueta,
      latiene: tiene.has(mt.numero),
      movimiento: seVe ? movimientoParaVer(mt.slug, generacion) : null,
    };
  });
  const formato = formatoDePartida(competition);

  return (
    <>
      {cabecera}
      <TablaDeMts
        participantId={yo.id}
        mts={mts}
        random={random}
        tablaDeLaRom={tablaDeLaRom}
        puedeTocar={!soloLectura(competition, gestiona)}
        // La partida solo se sabe leer en la 7ª; en los demás juegos, a mano
        leePartida={formato?.tipo === "oficial" && (formato.familia === "sm" || formato.familia === "usum")}
      />
    </>
  );
}
