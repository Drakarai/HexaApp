/**
 * **Los créditos de los dibujos** que usa la aplicación, para la Guía. Cada
 * grupo dice de dónde sale y qué se usa de él; están solo los que se usan de
 * verdad (contrastado con los scripts que los generan: `sprites-animados.py`,
 * `iconos-de-caja.py`, `anil-sprites.py` y lo que se baja de PokéAPI). Del
 * paquete de Essentials no se usan las huellas ni los sprites de «Following
 * Pokémon», y por eso no están.
 *
 * La lista de nombres es la que pasó el usuario, la de los créditos del
 * paquete «Animated Pokemon Sprites» y de los proyectos de Smogon.
 */

export type GrupoDeCreditos = {
  titulo: string;
  /** Qué se usa de ello en la aplicación */
  queSeUsa: string;
  nombres: string[];
};

export const CREDITOS_DE_SPRITES: GrupoDeCreditos[] = [
  {
    titulo: "Animated Pokemon Sprites (paquete para Pokémon Essentials)",
    queSeUsa: "Los sprites animados de la ficha del nº 650 en adelante y de las formas, y los iconos de caja.",
    nombres: ["Lucidious89", "Caruban", "Regis", "Rod", "kayzering"],
  },
  {
    titulo: "En lo que se basa ese paquete",
    queSeUsa: "Generation 8 Pack y Elite Battle: DX (sprites de batalla de la 1ª a la 5ª).",
    nombres: ["Golisopod User (Generation 8 Pack)", "Luka S.J. (Elite Battle: DX)"],
  },
  {
    titulo: "Plugin «Sprites Animados» (paquete Animated Pokemon Sprites)",
    queSeUsa: "Las animaciones de los sprites de la ficha.",
    nombres: [
      "Tenshi of War", "DPertierra", "Skyflyer", "Hellfire_raptor", "Antiant", "AshnixsLaw", "AyanoCloud", "Azrita",
      "BR0DE0", "Caruban", "Creobnil", "DanEx", "Diegotoon20", "dimbly", "ekurepu", "Ebaru", "EricLostie", "Falcon7",
      "Federico97_ez", "Fleimer_", "Franark122k", "Hellfire0raptor", "HM100", "HyperactiveFlummi", "iametrine",
      "Involuntary-Twitch", "ItsYugen", "jinta", "justnyxnow", "KingOfThe-X-Roads", "kiriaura", "Legitimate Username",
      "localghost", "lucasomi", "MallowOut", "mangalos810", "MCH4R1Z4RD", "N-Kin", "NoelleMBrooks", "Noobiess",
      "Nolo33", "OldSoulja", "OmegalingYT", "PKMarioG", "PomPomKing", "Poki Papillon", "PumpkinPastel", "RetroNC",
      "RadicalCharizard", "seleccion", "SelenaArmorclaw", "SkidMarc25", "Snivy101", "Sopita_Yorita",
      "SoulWardenInfinity", "TheAetherPlayer", "TheCynicalPoet", "Typhlito", "uppababy",
    ],
  },
  {
    titulo: "Sprite Projects de Smogon (X/Y, Sol/Luna, Espada/Escudo y Escarlata/Púrpura)",
    queSeUsa:
      "Los sprites al estilo de Blanco y Negro del nº 650 en adelante (los quietos, que sirve PokéAPI, y la base del paquete animado).",
    nombres: ["Los participantes de los Sprite Projects de Smogon"],
  },
  {
    titulo: "Sprites de batalla de la 6ª a la 9ª",
    queSeUsa: "Del nº 650 en adelante.",
    nombres: [
      "KingOfThe-X-Roads", "Mak", "Caruban", "jinxed", "leParagon", "Sopita_Yorita", "Azria", "Mashirosakura",
      "JordanosArt", "Abnayami", "OldSoulja", "Katten", "Divaruta 666", "Clara", "Skyflyer", "AshnixsLaw",
      "ace_stryfe",
    ],
  },
  {
    titulo: "Sprites de batalla de la 9ª",
    queSeUsa: "Los de Paldea.",
    nombres: ["Caruban", "ace_stryfe", "KingOfThe-X-Roads", "camiloveso", "Mak"],
  },
  {
    titulo: "Megas de Leyendas Pokémon: Z-A",
    queSeUsa: "Las megas nuevas (Mega Clefable, Mega Garchomp Z, Mega Zeraora…).",
    nombres: [
      "Alaguesia", "harveydentmd", "Marin", "MapleBranchWing", "Larry Turbo", "leParagon", "magnusbanette",
      "StarrWolf", "LuigiTKO", "ezerart", "JordanosArt", "DS Styled Gen 7+ Repository contributors",
      "Pokémon Shattered Light Team", "Golisopod User", "UberDunsparce", "Caruban",
    ],
  },
  {
    titulo: "Iconos de caja",
    queSeUsa: "Los iconos del Equipo y PC (el estilo «Todos iguales» y los que faltan en el de Espada y Escudo).",
    nombres: ["Caruban", "komeiji514", "pokeemerald-expansion contributors"],
  },
  {
    titulo: "PokéAPI",
    queSeUsa: "De donde se bajan los sprites quietos y animados de Blanco y Negro, los de HOME y los iconos, y los datos de la Pokédex.",
    nombres: ["PokéAPI y sus colaboradores"],
  },
  {
    titulo: "WikiDex",
    queSeUsa: "Los discos de MT de cada tipo, los de Escarlata y Púrpura (pestaña MTs de Equipo y PC).",
    nombres: ["WikiDex"],
  },
  {
    titulo: "Pokémon Añil",
    queSeUsa: "Los dibujos de sus pokémon, formas, megas y objetos propios.",
    nombres: ["El equipo de Pokémon Añil"],
  },
];
