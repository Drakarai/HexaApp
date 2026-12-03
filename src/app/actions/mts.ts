"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { assertCanActForParticipant } from "@/lib/competition";
import { mensajeDeError } from "@/lib/permiso";
import { mtsDelJuego, esLockeRandom, etiquetaDeNumero } from "@/lib/mts";
import tablas from "@/lib/partida/oficial-tablas.json";

/**
 * La pestaña MTs de Equipo y PC. Como el equipo, es **de cada uno**: ni quien
 * administra toca las MTs de otro (en un Soul Link tampoco: cada uno juega su
 * partida y tiene sus MTs).
 */
async function lasMtsDe(participantId: string) {
  const { user, participant } = await assertCanActForParticipant(participantId);
  if (participant.userId !== user.id) throw new Error("Las MTs son de cada uno: nadie más puede tocarlas.");
  const competicion = await prisma.competition.findUniqueOrThrow({
    where: { id: participant.competitionId },
    select: { gameId: true, juegoNoOficial: true, modality: true },
  });
  const delJuego = competicion.juegoNoOficial ? null : mtsDelJuego(competicion.gameId);
  if (!delJuego) throw new Error("En este locke no hay lista de MTs: es de un fangame o no tiene juego elegido.");
  return { participant, competicion, numeros: new Set(delJuego.map((m) => m.numero)) };
}

/** Las que tiene, tal cual salen de su partida: sustituyen a las de antes */
export async function guardarMtsDeLaPartidaAction(
  participantId: string,
  mts: number[],
): Promise<{ error?: string; ok?: string }> {
  try {
    const { participant, numeros } = await lasMtsDe(participantId);
    const validas = [...new Set((Array.isArray(mts) ? mts : []).filter((n) => Number.isInteger(n) && numeros.has(n)))].sort((a, b) => a - b);
    await prisma.participant.update({ where: { id: participant.id }, data: { mtsConseguidas: validas } });
    revalidatePath("/equipo/mts");
    return { ok: validas.length === 1 ? "1 MT en tu partida." : `${validas.length} MTs en tu partida.` };
  } catch (error) {
    return { error: mensajeDeError(error) };
  }
}

/** Marcar o desmarcar una a mano: para los juegos cuya partida no se lee, o para corregir */
export async function marcarMtAction(
  participantId: string,
  numero: number,
  latiene: boolean,
): Promise<{ error?: string }> {
  try {
    const { participant, numeros } = await lasMtsDe(participantId);
    if (!numeros.has(numero)) return { error: "Esa MT no está en este juego." };
    const ahora = new Set(participant.mtsConseguidas);
    if (latiene) ahora.add(numero);
    else ahora.delete(numero);
    await prisma.participant.update({
      where: { id: participant.id },
      data: { mtsConseguidas: [...ahora].sort((a, b) => a - b) },
    });
    revalidatePath("/equipo/mts");
    return {};
  } catch (error) {
    return { error: mensajeDeError(error) };
  }
}

/**
 * La tabla de MTs de **su** ROM, en un locke random: los números de movimiento
 * que el navegador ha sacado de su code.bin (`tablaDeMtsDelCodeBin`). Al
 * servidor solo llegan esos 100 números, no el archivo.
 */
export async function guardarTablaDeLaRomAction(
  participantId: string,
  movimientos: number[],
): Promise<{ error?: string; ok?: string }> {
  try {
    const { participant, competicion } = await lasMtsDe(participantId);
    if (!esLockeRandom(competicion.modality)) return { error: "Este locke no es random: sus MTs son las del juego." };
    if (!Array.isArray(movimientos) || movimientos.length !== 100) return { error: "Esa tabla no tiene las 100 MTs." };
    const nombres = (tablas as { movimientos: Record<string, string> }).movimientos;
    const slugs = movimientos.map((m) => (Number.isInteger(m) ? nombres[String(m)] : undefined));
    const falta = slugs.findIndex((s) => !s);
    if (falta >= 0) return { error: `La ${etiquetaDeNumero(falta + 1)} lleva un movimiento que no conozco (nº ${movimientos[falta]}).` };
    await prisma.participant.update({ where: { id: participant.id }, data: { mtsDeLaRom: slugs as string[] } });
    revalidatePath("/equipo/mts");
    return { ok: "Tabla de MTs de tu ROM guardada." };
  } catch (error) {
    return { error: mensajeDeError(error) };
  }
}
