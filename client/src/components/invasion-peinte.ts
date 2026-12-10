// La carte habitée de l'Invasion, peinte : la carte de nuit, et les trois
// figures de l'ennemi que la carte pose sur ses territoires — l'Amnésien, le
// Colosse des bastions, le vaisseau-mère. Leurs fichiers vivent dans
// `client/public/decors`, détourés et rognés pour les figures. `rapport` : la
// hauteur sur la largeur, pour réserver leur place.
//
// Écrit par `server/scripts/anime/decors.ts --livrer` : on ne le retouche pas
// à la main, on relance la chaîne. Rien tant qu’une des quatre manque : la
// carte se dessine alors par le code, comme avant. `monde` : le fond peint de
// la carte plein écran, sous ses contours (`MondeDeLInvasion`) ; sans lui,
// ses terres se dessinent par le code.

export interface InvasionPeinte {
  carte: string
  monde?: string
  amnesien: { src: string; rapport: number }
  colosse: { src: string; rapport: number }
  vaisseau: { src: string; rapport: number }
}

export const INVASION_PEINTE: InvasionPeinte | null = {
  carte: '/decors/invasion-carte-1074.754d552ba8.webp',
  monde: '/decors/invasion-monde-2560.d37071b7f3.webp',
  amnesien: { src: '/decors/invasion-amnesien-320.ac6d50e970.webp', rapport: 1.133 },
  colosse: { src: '/decors/invasion-colosse-320.407d6b52b6.webp', rapport: 1.247 },
  vaisseau: { src: '/decors/invasion-vaisseau-320.782881acec.webp', rapport: 0.518 },
}
