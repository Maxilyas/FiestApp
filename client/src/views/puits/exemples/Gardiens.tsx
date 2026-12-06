import { useEffect, useMemo, useState } from 'react'
import { ceQuIlsVoient, gardiensLa } from '../../../../../shared/puits/moules/gardiens'
import { Explorateur, GardienVuDeDessus } from '../plateaux/Gardiens'
import { SCENES_DES_GARDIENS, imagesDe, type SceneDesGardiens } from './gardiens'

/** Le temps d'une image : assez pour suivre un gardien de l'œil. */
const TOUR_MS = 850

/**
 * L'exemple d'un gardien (« Montre-moi ») : sa petite salle, où il fait ce qu'il fait, en boucle. C'est ici, et ici
 * seulement, que se voient pour les salles du noir ce qui prend (en rouge) et ce qui fait venir le curieux (en mauve),
 * et la ronde en pointillés : en jeu, il ne restera que son nez. Rien ne s'y touche — sauf pour qui a demandé moins de
 * mouvement à son appareil : rien n'y bouge alors seul, un bouton fait passer au tour suivant.
 */
export function ExempleDesGardiens({ scene }: { scene: SceneDesGardiens }) {
  const s = SCENES_DES_GARDIENS[scene]
  const { f } = s
  const images = useMemo(() => imagesDe(scene), [scene])
  const [n, setN] = useState(0)
  const [calme, setCalme] = useState(false)
  useEffect(() => {
    // Lu après le premier rendu : l'épreuve rend la scène dans Node, où il n'y a ni fenêtre ni préférence.
    const sansMouvement = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setCalme(sansMouvement)
    if (sansMouvement) return
    const horloge = window.setInterval(() => setN(x => (x + 1) % images.length), TOUR_MS)
    return () => window.clearInterval(horloge)
  }, [images.length])
  const e = images[n % images.length]!
  const la = gardiensLa(f, e)
  const { pris, intrigue } = ceQuIlsVoient(f, e)
  const rondes = new Set(f.gardiens.flatMap(g => g.ronde))
  return (
    <div className="pz-ga pz-ex-ga">
      <div className="pz-ga-salle" role="img" aria-label={s.mots} style={{ gridTemplateColumns: `repeat(${f.large}, minmax(0, 1fr))` }}>
        {Array.from({ length: f.large * f.haut }, (_, c) => {
          if (f.piliers.includes(c)) return <i key={c} className="pz-ga-case pz-ga-pilier" />
          const garde = la.find(g => g.c === c)
          const classes = ['pz-ga-case', pris.includes(c) ? 'pz-ga-vue' : intrigue.includes(c) ? 'pz-ex-ga-intrigue' : '', !garde && rondes.has(c) ? 'pz-ga-ronde' : ''].filter(Boolean).join(' ')
          return (
            <i key={c} className={classes}>
              {garde ? <GardienVuDeDessus sorte={garde.sorte} d={garde.d} alerte={garde.alerte} /> : !s.sansJoueur && c === e.ici ? <Explorateur /> : null}
              {garde?.alerte && <b className="pz-ga-alerte">!</b>}
            </i>
          )
        })}
      </div>
      <p className="pz-ex-dit" aria-hidden="true">
        {s.mots}
      </p>
      <p className="pz-ex-ga-teintes" aria-hidden="true">
        <span><i className="pz-ex-ga-rouge" /> pris</span>
        {scene === 'curieux' && <span><i className="pz-ex-ga-mauve" /> il vient voir</span>}
      </p>
      {calme && (
        <button type="button" className="pz-lien" onClick={() => setN(x => (x + 1) % images.length)}>
          Le tour suivant
        </button>
      )}
    </div>
  )
}
