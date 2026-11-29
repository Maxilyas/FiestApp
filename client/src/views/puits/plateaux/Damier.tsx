import { useState, type CSSProperties } from 'react'
import { dominoSur, estTrou, sombre, voisines, type CoupDeDamier, type EtatDeDamier, type FicheDeDamier } from '../../../../../shared/puits/moules/damier'
import type { PropsDuPlateau } from './plateau'

/**
 * Un damier à couvrir de dominos : on touche une case, puis sa voisine. La case
 * qu'on tient vit ici, en état de composant ; la règle ne reçoit que le domino
 * entier. Le nom d'une case (« c3, sombre ») ne change pas : « couverte ou
 * choisie » se dit par `aria-pressed`.
 */
export function PlateauDeDamier({ f, e, agir, fige }: PropsDuPlateau<FicheDeDamier, EtatDeDamier, CoupDeDamier>) {
  const [main, setMain] = useState<number | null>(null)
  const n = f.cote
  const libre = (i: number) => !estTrou(f, i) && !dominoSur(e, i)
  const cible = main === null ? [] : voisines(n, main).filter(libre)
  const toucher = (i: number) => {
    if (dominoSur(e, i)) return agir({ ote: i })
    if (main === null) return setMain(i)
    if (main === i) return setMain(null)
    // Une case qui n'est pas voisine de la première la remplace : un doigt qui a visé à côté se reprend sans bruit.
    if (voisines(n, main).includes(i)) return agir({ pose: [main, i] })
    setMain(i)
  }
  return (
    <div className="pz-da">
      <div className="pz-da-plateau" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, maxWidth: n * 54 }} role="group" aria-label={`Un damier de ${n} cases de côté${f.trous.length ? `, ${f.trous.length} ${f.trous.length > 1 ? 'cases ôtées' : 'case ôtée'}` : ''}`}>
        {Array.from({ length: n * n }, (_, i) => {
          const d = dominoSur(e, i)
          let ombre: string | undefined
          if (d) {
            // Le domino est un seul objet : sa bordure s'arrête là où il continue sur la case d'à côté.
            const autre = d[0] === i ? d[1] : d[0]
            const dr = Math.floor(autre / n) - Math.floor(i / n)
            const dc = (autre % n) - (i % n)
            const bords: string[] = []
            if (dr !== -1) bords.push('inset 0 3px 0 0 #1a1412')
            if (dr !== 1) bords.push('inset 0 -3px 0 0 #1a1412')
            if (dc !== -1) bords.push('inset 3px 0 0 0 #1a1412')
            if (dc !== 1) bords.push('inset -3px 0 0 0 #1a1412')
            ombre = bords.join(',')
          }
          const trou = estTrou(f, i)
          const classes = ['pz-da-case', sombre(n, i) ? 'pz-da-sombre' : '', trou ? 'pz-da-trou' : '', d ? 'pz-da-pose' : '', i === main ? 'pz-da-main' : '', cible.includes(i) ? 'pz-da-voisine' : ''].filter(Boolean).join(' ')
          return (
            <button
              key={i}
              type="button"
              className={classes}
              style={ombre ? ({ '--pz-da-o': ombre } as CSSProperties) : undefined}
              aria-label={`Case ${'abcdefgh'[i % n]}${n - Math.floor(i / n)}, ${sombre(n, i) ? 'sombre' : 'claire'}${trou ? ', ôtée' : ''}`}
              aria-pressed={trou ? undefined : !!d || i === main}
              disabled={fige || trou}
              onClick={() => toucher(i)}
            />
          )
        })}
      </div>
      <div className="pz-da-pied">
        <p>{main === null ? 'Touche une case, puis sa voisine.' : 'Touche une case voisine.'}</p>
        <button type="button" className="pz-lien" disabled={fige} onClick={() => agir({ impossible: true })}>
          C’est impossible
        </button>
      </div>
    </div>
  )
}
