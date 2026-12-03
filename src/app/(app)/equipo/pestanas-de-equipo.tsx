import { PestanasEnlace } from "@/components/pestanas-enlace";

/** Las dos caras de Equipo y PC: el equipo con la caja, y las MTs */
export function PestanasDeEquipo({ activa }: { activa: "equipo" | "mts" }) {
  return (
    <PestanasEnlace
      etiqueta="Equipo y PC"
      activa={activa}
      className="mb-5"
      opciones={[
        { valor: "equipo", rotulo: "Equipo y caja", href: "/equipo" },
        { valor: "mts", rotulo: "MTs", href: "/equipo/mts" },
      ]}
    />
  );
}
