import { menaces, PIECES_DEchiquier, type CoupDEchiquier, type EtatDEchiquier, type FicheDEchiquier, type PieceDEchiquier } from '../../../../../shared/puits/moules/echiquier'
import { pluriel } from '../../../../../shared/puits/socle'
import type { PropsDuPlateau } from './plateau'

// Les pièces sont des glyphes, pas des caractères : ♛ et ♝ n'ont pas le même dessin d'un téléphone à l'autre, et manquent à certains.
const PIECES_DESSINEES: Record<PieceDEchiquier, readonly string[]> = {
  reine: ['#...#...#', '#...#...#', '##.###.##', '#########', '.#######.', '.#######.', '..#####..', '.#######.', '#########'],
  fou: ['....#....', '...###...', '..##.##..', '..#####..', '...###...', '...###...', '..#####..', '.#######.', '.#######.'],
}

function Piece({ piece }: { piece: PieceDEchiquier }) {
  return (
    <svg className="pz-glyphe" viewBox="0 0 9 9" width="62%" height="62%" shapeRendering="crispEdges" aria-hidden="true">
      {PIECES_DESSINEES[piece].flatMap((ligne, y) => [...ligne].map((c, x) => (c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width="1.03" height="1.03" fill="currentColor" /> : null)))}
    </svg>
  )
}

/**
 * Un damier où l'on pose des pièces : toucher une case libre y pose une pièce,
 * toucher une pièce l'ôte. Rien à tenir en main — chaque toucher est un coup.
 * Le nom d'une case (« e4 ») ne change pas : « pièce posée » se dit par
 * `aria-pressed`, et le compte sous le damier dit ce que l'œil cherche mal.
 * Une pièce du Sphinx (`imposees`) se touche aussi : la règle la refuse, et
 * c'est lui qui dit qu'elle reste.
 */
export function PlateauDEchiquier({ f, e, agir, fige }: PropsDuPlateau<FicheDEchiquier, EtatDEchiquier, CoupDEchiquier>) {
  const p = PIECES_DEchiquier[f.piece]
  const n = f.cote
  const m = menaces(f, e)
  const enConflit = e.poses.filter(i => m[i]).length
  const sansGarde = m.filter((x, i) => !x && !e.poses.includes(i)).length
  const etat =
    f.but === 'garde'
      ? sansGarde ? `${pluriel(sansGarde, 'case')} sans garde` : 'Tout est gardé.'
      : enConflit ? <span className="pz-ec-faux">{enConflit} {p.noms} se menacent</span> : e.poses.length ? `Aucun${p.une === 'une' ? 'e' : ''} ne se menace.` : ''
  return (
    <div className="pz-ec">
      <div className="pz-ec-plateau" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, maxWidth: n * 54 }} role="group" aria-label={`Un damier de ${n} cases de côté`}>
        {m.map((sous, i) => {
          const la = e.poses.includes(i)
          const sienne = !!f.imposees?.includes(i)
          const conflit = la && sous > 0 && f.but !== 'garde'
          // Une pièce que le Sphinx a posée lui-même prend le fond d'or de ses nombres donnés au carré magique : ce qui ne
          // s'ôte pas se voit d'un coup d'œil, avant qu'on le touche.
          const classes = ['pz-ec-case', (Math.floor(i / n) + (i % n)) % 2 ? 'pz-ec-sombre' : '', sous ? 'pz-ec-menacee' : '', conflit ? 'pz-ec-conflit' : '', sienne ? 'pz-ec-imposee' : ''].filter(Boolean).join(' ')
          return (
            <button key={i} type="button" className={classes} aria-label={`Case ${'abcdefgh'[i % n]}${n - Math.floor(i / n)}${sienne ? `, ${p.une} ${p.nom} du Sphinx` : ''}`} aria-pressed={la} disabled={fige} onClick={() => agir(la ? { ote: i } : { pose: i })}>
              {la && <Piece piece={f.piece} />}
            </button>
          )
        })}
      </div>
      <p className="pz-ec-compte" aria-live="polite">{etat}</p>
    </div>
  )
}
