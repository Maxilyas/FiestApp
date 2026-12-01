import type { CSSProperties } from 'react'
import { ariane, murDeLAriane, type CoupDAriane, type EtatDAriane, type FicheDAriane } from '../../../../../shared/puits/moules/ariane'
import type { PropsDuPlateau } from './plateau'

/** Les quatre côtés d'une case : où mène un pas, et le nom de la classe du trait ou du mur de ce côté. */
const COTES = [
  { nom: 'h', dx: 0, dy: -1 },
  { nom: 'b', dx: 0, dy: 1 },
  { nom: 'g', dx: -1, dy: 0 },
  { nom: 'd', dx: 1, dy: 0 },
] as const

/**
 * Le fil d'Ariane : la salle, ses pierres numérotées et ses murs, et le fil d'or
 * déroulé de case en case depuis la première pierre. On touche une case voisine
 * du bout du fil pour l'y mener — celles où il peut aller ont leur liseré —, une
 * case du fil pour le rembobiner jusque-là.
 */
export function PlateauDAriane({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDAriane, EtatDAriane, CoupDAriane>) {
  const { large, haut } = f
  const rang = new Map(e.fil.map((c, i) => [c, i]))
  const tete = e.fil[e.fil.length - 1]!
  const pierre = new Map(f.pierres.map(p => [p.case, p.n]))
  const voisine = (c: number, cote: (typeof COTES)[number]) => {
    const x = (c % large) + cote.dx
    const y = Math.floor(c / large) + cote.dy
    return x < 0 || x >= large || y < 0 || y >= haut ? -1 : y * large + x
  }
  const permis = new Set(COTES.map(k => voisine(tete, k)).filter(v => v >= 0 && !fige && ariane.jouer(f, e, { va: v }).etat))
  const toucher = (c: number) => {
    if (permis.has(c)) return agir({ va: c })
    const i = rang.get(c)
    if (i !== undefined && i < e.fil.length - 1) return agir({ revient: i })
    if (c === tete) return dire('C’est le bout du fil : touche une case voisine pour l’y mener.')
    // Une case voisine refusée : la règle dit pourquoi (un mur, une pierre hors de son tour).
    const r = ariane.jouer(f, e, { va: c })
    dire(r.refus ?? 'Le fil avance d’une case à la fois : touche une case voisine de son bout.')
  }
  return (
    <div className="pz-ar" style={{ '--pz-ar-l': large, '--pz-ar-h': haut } as CSSProperties}>
      <div className="pz-ar-salle" role="group" aria-label={`La salle : ${large} colonnes, ${haut} rangées`} style={{ gridTemplateColumns: `repeat(${large}, minmax(0, 1fr))` }}>
        {Array.from({ length: large * haut }, (_, c) => {
          const i = rang.get(c)
          const murs = COTES.filter(k => {
            const v = voisine(c, k)
            return v >= 0 && murDeLAriane(f, c, v)
          })
          // Le fil, dans cette case : vers la case d'avant et celle d'après.
          const traits = i === undefined ? [] : COTES.filter(k => [e.fil[i - 1], e.fil[i + 1]].includes(voisine(c, k)))
          const n = pierre.get(c)
          const classes = ['pz-ar-case', ...murs.map(k => `pz-ar-m${k.nom}`), i !== undefined ? 'pz-ar-fil' : '', c === tete ? 'pz-ar-tete' : '', permis.has(c) ? 'pz-ar-permis' : ''].filter(Boolean).join(' ')
          const dit = [
            `${'abcdefg'[c % large] ?? ''}${Math.floor(c / large) + 1}`,
            n ? `pierre ${n}` : '',
            c === tete ? 'le bout du fil' : i !== undefined ? 'le fil y passe' : 'libre',
            murs.length ? `mur ${murs.map(k => ({ h: 'en haut', b: 'en bas', g: 'à gauche', d: 'à droite' })[k.nom]).join(', ')}` : '',
          ].filter(Boolean)
          return (
            <button key={c} type="button" className={classes} aria-label={dit.join(', ')} disabled={fige} onClick={() => toucher(c)}>
              {traits.map(k => (
                <i key={k.nom} className={`pz-ar-trait pz-ar-trait-${k.nom}`} />
              ))}
              {i !== undefined && <i className="pz-ar-noeud" />}
              {n && <b className="pz-ar-pierre">{n}</b>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
