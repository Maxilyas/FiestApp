import { useState } from 'react'
import { lireLEgalite, planDesAllumettes, type CoupDAllumettes, type EtatDAllumettes, type FicheDAllumettes, type Genre } from '../../../../../shared/puits/moules/allumettes'
import type { PropsDuPlateau } from './plateau'

const POSITIONS = ['en haut', 'en haut à droite', 'en bas à droite', 'en bas', 'en bas à gauche', 'en haut à gauche', 'au milieu']

// Un bâtonnet : où il tombe dans son symbole, selon sa nature. `u` est l’épaisseur d’une allumette.
function barre(genre: Genre, k: number, W: number, H: number, u: number): { x: number; y: number; w: number; h: number } {
  const Wo = Math.round(W * 0.85)
  if (genre === 'd') {
    const long = W - 2.2 * u, haut = (H - 3 * u) / 2
    return [
      { x: 1.1 * u, y: 0, w: long, h: u },
      { x: W - u, y: u, w: u, h: haut },
      { x: W - u, y: (H + u) / 2, w: u, h: haut },
      { x: 1.1 * u, y: H - u, w: long, h: u },
      { x: 0, y: (H + u) / 2, w: u, h: haut },
      { x: 0, y: u, w: u, h: haut },
      { x: 1.1 * u, y: (H - u) / 2, w: long, h: u },
    ][k]!
  }
  if (genre === 'o') return k === 0 ? { x: 0, y: (H - u) / 2, w: Wo, h: u } : { x: (Wo - u) / 2, y: (H - Wo) / 2, w: u, h: Wo }
  return { x: 0, y: k === 0 ? H / 2 - 1.7 * u : H / 2 + 0.7 * u, w: Wo, h: u }
}

/**
 * Une égalité en allumettes. L’allumette qu’on tient (la place d’où on l’a
 * prise) vit ici : la règle ne reçoit que le déplacement entier. Tenue, elle
 * laisse sa place vide en pointillé d’or, et toutes les places libres se
 * montrent en pointillé.
 */
export function PlateauDAllumettes({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDAllumettes, EtatDAllumettes, CoupDAllumettes>) {
  const [prise, setPrise] = useState<number | null>(null)
  const { genres, places } = planDesAllumettes(f)
  const n = genres.length
  const g = 10
  // Chiffres de 54 pixels au plus ; une égalité plus longue les rétrécit, pour que rien ne déborde des 328.
  const W = Math.min(54, Math.floor((328 - (n - 1) * g) / (genres.filter(x => x === 'd').length + 0.85 * genres.filter(x => x !== 'd').length)))
  const H = Math.round(W * 1.9), u = Math.round(W * 0.2)
  const main = prise !== null
  // Ce qu’on voit : la grille sans l’allumette tenue.
  const vu = e.occ.map((b, i) => (i === prise ? 0 : b))
  const nom = (s: number) => (genres[s] === 'd' ? `Chiffre ${genres.slice(0, s + 1).filter(x => x === 'd').length}` : genres[s] === 'o' ? 'Signe d’opération' : 'Signe égal')
  const lieu = (p: { k: number; genre: Genre }) => (p.genre === 'd' ? POSITIONS[p.k]! : p.genre === 'o' ? (p.k ? 'barre verticale' : 'barre horizontale') : p.k ? 'barre du bas' : 'barre du haut')

  const toucher = (i: number) => {
    if (vu[i]) return setPrise(i)
    if (prise === null) return dire('Prends d’abord une allumette.')
    if (i === prise) return setPrise(null)
    agir({ deplace: [prise, i] })
  }

  const symboles = genres.map((genre, s) => {
    const boite = genre === 'd' ? W : Math.round(W * 0.85)
    const bats = places.flatMap((p, i) => {
      const pleine = vu[i] === 1
      if (p.s !== s || (!pleine && !main)) return []
      const b = barre(genre, p.k, W, H, u)
      const vertical = b.h > b.w
      return [
        <button
          key={i}
          type="button"
          className={pleine ? 'pz-al-allu' : i === prise ? 'pz-al-vide pz-al-origine' : 'pz-al-vide'}
          style={{ left: b.x, top: b.y, width: b.w, height: b.h, ['--pz-al-sens' as string]: `${vertical ? 180 : 90}deg` }}
          aria-label={`${nom(s)}, ${lieu(p)}`}
          aria-pressed={pleine ? false : undefined}
          disabled={fige}
          onClick={() => toucher(i)}
        />,
      ]
    })
    return (
      <div key={s} className="pz-al-sym" style={{ width: boite, height: H }}>
        {bats}
      </div>
    )
  })
  const l = lireLEgalite(f, e.occ)
  const depart = lireLEgalite(f, planDesAllumettes(f).occ)
  return (
    <div className="pz-al">
      <div className="pz-al-table" style={{ ['--pz-al-g' as string]: `${g}px` }} role="group" aria-label={`Une égalité en allumettes : ${depart.texte}`}>
        {symboles}
      </div>
      <div className="pz-al-pied">
        {main ? (
          <>
            <p>Pose l’allumette sur une place en pointillé.</p>
            <span className="pz-al-main" role="img" aria-label="Une allumette en main" />
          </>
        ) : (
          <>
            <p>Touche une allumette pour la prendre.</p>
            <span className={`pz-al-lu${l.bien ? (l.juste ? ' pz-al-juste' : ' pz-al-faux') : ''}`} role="img" aria-label={`Tu lis : ${l.texte}`}>
              {l.texte}
            </span>
          </>
        )}
      </div>
    </div>
  )
}
