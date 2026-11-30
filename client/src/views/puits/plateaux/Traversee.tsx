import { useState, type CSSProperties } from 'react'
import { pluriel } from '../../../../../shared/puits/socle'
import type { CoupDeTraversee, EtatDeTraversee, FicheDeTraversee, Passager } from '../../../../../shared/puits/moules/traversee'
import type { PropsDuPlateau } from './plateau'

/**
 * Une traversée : l'autre rive en haut, l'eau et la barque, le départ en bas.
 * On touche qui embarque, puis la barque. Qui est à bord vit ici : la règle ne
 * reçoit que la barque qui part, avec ses passagers.
 */
export function PlateauDeTraversee({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeTraversee, EtatDeTraversee, CoupDeTraversee>) {
  const [bord, setBord] = useState<string[]>([])
  const embarquer = (p: Passager) => {
    if (bord.includes(p.cle)) return setBord(bord.filter(c => c !== p.cle))
    // Les refus d'avance disent ce que la règle dirait : les mêmes mots (`refusDeLaBarque`).
    if (e.rive[p.cle] !== e.barque) return dire('La barque est sur l’autre rive.')
    if (bord.length >= f.places) return dire(f.places > 1 ? `La barque ne porte que ${f.places} passagers.` : 'La barque ne porte qu’un passager.')
    setBord([...bord, p.cle])
  }
  const jeton = (p: Passager, aBord: boolean) => (
    <button
      key={p.cle}
      type="button"
      className="pz-tr-qui"
      style={p.teinte ? ({ '--pz-teinte': p.teinte } as CSSProperties) : undefined}
      // Son nom ne change pas quand il embarque : l'état se dit par `aria-pressed`, et un lecteur d'écran garde son repère.
      aria-label={p.nom}
      aria-pressed={aBord}
      disabled={fige}
      onClick={() => embarquer(p)}
    >
      <span aria-hidden="true">{p.signe}</span>
      {p.marque && <b aria-hidden="true">{p.marque}</b>}
    </button>
  )
  // Chaque rive est un groupe à son nom : trois « Un moine » de suite ne disaient pas au lecteur d'écran sur quelle rive
  // il les touchait (Théo et Hugo, la tablée du 30 novembre 2026). Le nom d'un passager, lui, ne change pas (plus haut).
  const rive = (cote: 0 | 1) => (
    <div className={cote ? 'pz-tr-rive pz-tr-arrivee' : 'pz-tr-rive'} role="group" aria-label={cote ? 'L’autre rive' : 'Le départ'}>
      <small aria-hidden="true">{cote ? 'L’autre rive' : 'Le départ'}</small>
      {f.passagers.filter(p => e.rive[p.cle] === cote && !bord.includes(p.cle)).map(p => jeton(p, false))}
    </div>
  )
  const aBord = f.passagers.filter(p => bord.includes(p.cle))
  return (
    <div className="pz-tr">
      {rive(1)}
      <div className={e.barque ? 'pz-tr-eau pz-tr-la-bas' : 'pz-tr-eau'}>
        <div className="pz-tr-barque">
          <span className="pz-tr-bord" role="group" aria-label="À bord">
            {aBord.map(p => jeton(p, true))}
          </span>
          <button type="button" className="pz-tr-part" disabled={fige || !aBord.length} onClick={() => agir({ traverse: bord })}>
            {aBord.length ? (e.barque ? 'Traverser ↓' : 'Traverser ↑') : `${f.barque || 'La barque'} · ${pluriel(f.places, 'place')}`}
          </button>
        </div>
      </div>
      {rive(0)}
    </div>
  )
}
