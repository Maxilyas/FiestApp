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
// ses terres se dessinent par le code. `arrivee` : les poses du chef et de
// son second, que l'animation de leur arrivée enchaîne — toutes dans la même
// toile carrée, détourées, jamais rognées : l'une se pose sur l'autre sans
// sauter ; rien tant qu’une pose manque.

export interface InvasionPeinte {
  carte: string
  monde?: string
  amnesien: { src: string; rapport: number }
  colosse: { src: string; rapport: number }
  vaisseau: { src: string; rapport: number }
  arrivee?: Record<string, string>
}

export const INVASION_PEINTE: InvasionPeinte | null = {
  carte: '/decors/invasion-carte-1074.754d552ba8.webp',
  monde: '/decors/invasion-monde-2560.d37071b7f3.webp',
  amnesien: { src: '/decors/invasion-amnesien-320.ac6d50e970.webp', rapport: 1.133 },
  colosse: { src: '/decors/invasion-colosse-320.407d6b52b6.webp', rapport: 1.247 },
  vaisseau: { src: '/decors/invasion-vaisseau-320.782881acec.webp', rapport: 0.518 },
  arrivee: {
    'chef': '/decors/invasion-colosse-512.f9d122e2bb.webp',
    'second': '/decors/invasion-amnesien-512.62a7136d4d.webp',
    'chef-rire': '/decors/invasion-chef-rire-512.afb5d53b33.webp',
    'chef-menace': '/decors/invasion-chef-menace-512.e56aca99c4.webp',
    'chef-oubli': '/decors/invasion-chef-oubli-512.a7d14fa977.webp',
    'chef-stupeur': '/decors/invasion-chef-stupeur-512.9b1ebe4dc4.webp',
    'second-souffle': '/decors/invasion-second-souffle-512.1608c5c357.webp',
    'second-chapardeur': '/decors/invasion-second-chapardeur-512.7481a0462d.webp',
    'second-surpris': '/decors/invasion-second-surpris-512.0e8e6fa431.webp',
    'second-rire': '/decors/invasion-second-rire-512.9c2ede72ee.webp',
  },
}
