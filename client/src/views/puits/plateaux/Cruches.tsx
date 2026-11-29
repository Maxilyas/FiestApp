import { useState } from 'react'
import { butDesCruches, type CoupDeCruches, type EtatDeCruches, type FicheDeCruches } from '../../../../../shared/puits/moules/cruches'
import type { PropsDuPlateau } from './plateau'

/**
 * Des cruches : on en touche une, puis celle où verser — ou la fontaine, quand
 * il y en a une. La cruche qu'on tient vit ici ; la règle ne reçoit que le
 * geste entier.
 */
export function PlateauDeCruches({ f, e, agir, fige }: PropsDuPlateau<FicheDeCruches, EtatDeCruches, CoupDeCruches>) {
  const [tenue, setTenue] = useState<number | null>(null)
  const haut = Math.max(...f.vases.map(v => v.cap))
  const toucher = (i: number) => {
    if (tenue === null) return setTenue(i)
    if (tenue === i) return setTenue(null)
    agir({ verse: [tenue, i] })
  }
  return (
    <div className="pz-cr">
      <p className="pz-cr-but">{butDesCruches(f)}</p>
      <div className="pz-cr-vases">
        {f.vases.map((v, i) => (
          <button key={i} type="button" className={tenue === i ? 'pz-cr-vase pz-cr-tenue' : 'pz-cr-vase'} aria-pressed={tenue === i} aria-label={`${v.nom} : ${e.n[i]} sur ${v.cap}`} disabled={fige} onClick={() => toucher(i)}>
            <b aria-hidden="true">{e.n[i]}</b>
            <span className="pz-cr-verre" style={{ height: Math.round(34 + (96 * v.cap) / haut) }} aria-hidden="true">
              <i className="pz-cr-eau" style={{ height: `${(100 * e.n[i]!) / v.cap}%` }} />
            </span>
            <small aria-hidden="true">
              {v.nom} · {v.cap}
            </small>
          </button>
        ))}
      </div>
      {f.fontaine && (
        <div className="pz-cr-gestes">
          <button type="button" className="pz-bouton" disabled={fige || tenue === null} onClick={() => tenue !== null && agir({ remplit: tenue })}>
            Remplir à la fontaine
          </button>
          <button type="button" className="pz-bouton" disabled={fige || tenue === null} onClick={() => tenue !== null && agir({ vide: tenue })}>
            Vider
          </button>
        </div>
      )}
    </div>
  )
}
