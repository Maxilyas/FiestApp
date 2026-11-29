import { useState } from 'react'
import { alignements, ecritNombre, estDonnee, type CoupDeCarre, type EtatDeCarre, type FicheDeCarre } from '../../../../../shared/puits/moules/carre'
import type { PropsDuPlateau } from './plateau'

/**
 * Un carré à remplir : on touche un nombre de la réserve, puis une case. Le
 * nombre tenu et la réserve qui montre ses moitiés vivent ici ; la règle ne
 * reçoit que « ce nombre dans cette case » ou « cette case vidée ». Les sommes
 * de chaque alignement se lisent au bord, et passent à l’or quand elles sont justes.
 */
export function PlateauDeCarre({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeCarre, EtatDeCarre, CoupDeCarre>) {
  const [main, setMain] = useState<number | null>(null)
  const [demi, setDemi] = useState(false)
  const n = f.cote
  const lignes = alignements(n)
  // Trois lignes de 50 pixels laissent la place à la réserve et au doute ; quatre tiennent à 46.
  const cote = n > 3 ? 46 : 50
  const k = [...Array(n).keys()]

  const somme = (l: number[], nom: string, fleche?: string) => {
    const v = l.map(i => e.g[i] ?? null)
    const s = v.reduce<number>((a, x) => a + (x ?? 0), 0)
    const pleine = v.every(x => x != null)
    const aucune = !v.some(x => x != null)
    const etat = pleine ? (s === f.somme ? ' pz-ca-juste' : ' pz-ca-fausse') : ''
    return (
      <span key={nom} className={`pz-ca-somme${etat}${fleche ? ' pz-ca-biais' : ''}`} role="img" aria-label={`${nom} : ${aucune ? 'rien' : ecritNombre(s)}${pleine ? '' : ', à finir'}`}>
        {(fleche ?? '') + (aucune ? '·' : ecritNombre(s))}
      </span>
    )
  }

  const une = (i: number) => {
    const x = e.g[i] ?? null
    const nom = `Ligne ${Math.floor(i / n) + 1}, colonne ${(i % n) + 1}`
    if (estDonnee(f, i)) {
      return (
        <span key={i} className="pz-ca-case pz-ca-donnee" role="img" aria-label={`${nom} : ${ecritNombre(x!)}, posé par le Sphinx`}>
          {ecritNombre(x!)}
        </span>
      )
    }
    return (
      <button
        key={i}
        type="button"
        className={`pz-ca-case${x == null ? ' pz-ca-vide' : ''}${x == null && main !== null ? ' pz-ca-attend' : ''}`}
        aria-label={`${nom} : ${x == null ? 'vide' : ecritNombre(x)}`}
        disabled={fige}
        onClick={() => {
          if (x != null) return agir({ vide: i })
          if (main === null) return dire('Touche d’abord un nombre de la réserve.')
          agir({ met: [i, main] })
        }}
      >
        {x == null ? '' : ecritNombre(x)}
      </button>
    )
  }

  const reserve = f.nombres.filter(x => !Object.values(f.donnes ?? {}).includes(demi ? x + 0.5 : x)).map(x => (demi ? x + 0.5 : x))
  return (
    <div className="pz-ca">
      <div className="pz-ca-grille" style={{ gridTemplateColumns: `repeat(${n}, ${cote}px) 44px`, ['--pz-ca-c' as string]: `${cote}px` }} role="group" aria-label={`Un carré de ${n} cases de côté : chaque alignement doit faire ${f.somme}`}>
        {/* La diagonale qui monte finit en haut à droite : sa somme l’y attend, au-dessus de celles des lignes. */}
        {somme(lignes[2 * n + 1]!, 'La diagonale qui monte', '↗︎ ')}
        {k.flatMap(r => [...k.map(c => une(r * n + c)), somme(lignes[r]!, `Ligne ${r + 1}`)])}
        {k.map(c => somme(lignes[n + c]!, `Colonne ${c + 1}`))}
        {somme(lignes[2 * n]!, 'La diagonale qui descend', '↘︎ ')}
      </div>
      <div className="pz-ca-reserve" role="group" aria-label="La réserve">
        {reserve.map(x => (
          <button key={x} type="button" className={main === x ? 'pz-ca-jeton pz-ca-choisi' : 'pz-ca-jeton'} disabled={fige || e.g.includes(x)} aria-pressed={main === x} aria-label={`Le ${ecritNombre(x)}`} onClick={() => setMain(main === x ? null : x)}>
            {ecritNombre(x)}
          </button>
        ))}
        {f.demis && (
          <button
            type="button"
            className="pz-ca-jeton pz-ca-demi"
            disabled={fige}
            aria-pressed={demi}
            aria-label="Ajouter une moitié à chaque nombre de la réserve"
            onClick={() => {
              setDemi(!demi)
              setMain(null)
            }}
          >
            +½
          </button>
        )}
      </div>
      {f.doute && (
        <button type="button" className="pz-lien" disabled={fige} onClick={() => dire(f.pourtant ?? 'Si, c’est possible.')}>
          C’est impossible
        </button>
      )}
    </div>
  )
}
