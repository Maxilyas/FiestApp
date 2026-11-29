// Le dessin de chaque moule, en neuf lignes de neuf points : son icône sur une
// corde, à l'atelier, au récit — et sur un plateau qui la reprend (une lampe).
// À part du registre des plateaux : un plateau qui dessine son propre moule
// l'importerait en rond.

export const GLYPHES: Readonly<Record<string, readonly string[]>> = {
  traversee: ['.........', '....#....', '....##...', '....###..', '....#....', '#########', '.#######.', '..#####..', '.........'],
  cruches: ['..#####..', '...###...', '..#####..', '.#######.', '.#######.', '.#######.', '.#######.', '..#####..', '.........'],
  lampes: ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '..#####..', '...###...', '.#.....#.', '....#....'],
  sabliers: ['#########', '.#######.', '..#####..', '...###...', '....#....', '...#.#...', '..#.#.#..', '.#.###.#.', '#########'],
  grenouilles: ['.........', '.##...##.', '####.####', '#.#####.#', '#########', '##.....##', '.#######.', '###...###', '##.....##'],
  glisser: ['#########', '#.......#', '#.##.##.#', '#.##.##.#', '#.......#', '#.##....#', '#.##....#', '#.......#', '#########'],
  echiquier: ['#...#...#', '#...#...#', '##.###.##', '#########', '.#######.', '.#######.', '..#####..', '.#######.', '#########'],
  damier: ['#########', '#.#.#.###', '.#.#.#.##', '#.#.#.###', '.#.#.#...', '#####.###', '#####.###', '.....#...', '#########'],
  carre: ['#########', '#...#...#', '#...#...#', '#...#...#', '#########', '#...#...#', '#...#...#', '#...#...#', '#########'],
  trait: ['....#....', '...#.#...', '..#...#..', '.#######.', '.##...##.', '.#.#.#.#.', '.#..#..#.', '.#.#.#.#.', '.#######.'],
  allumettes: ['.......##', '......###', '.....###.', '....###..', '...###...', '..###....', '.###.....', '###......', '##.......'],
  dalles: ['.........', '##.##.##.', '##.##.##.', '.........', '.##.##.##', '.##.##.##', '.........', '##.##.##.', '##.##.##.'],
  cailloux: ['.........', '....##...', '...####..', '....##...', '.##...##.', '####.####', '####.####', '.##...##.', '.........'],
  tablette: ['##.##....', '##.##....', '.........', '##.##.##.', '##.##.##.', '.........', '##.##.##.', '##.##.##.', '.........'],
}

/** Le dessin d'un moule, point par point : un pictogramme de jeu d'autrefois, à la couleur du texte. */
export function DessinDeMoule({ moule, taille }: { moule: string; taille: number }) {
  const lignes = GLYPHES[moule]
  if (!lignes) return <span className="pz-glyphe" style={{ width: taille, height: taille }} aria-hidden="true" />
  return (
    <svg className="pz-glyphe" width={taille} height={taille} viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      {lignes.flatMap((ligne, y) => [...ligne].map((c, x) => (c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
  )
}
