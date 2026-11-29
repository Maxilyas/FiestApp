import { useState } from 'react'
import type { CoupDeDalles, EtatDeDalles, FicheDeDalles } from '../../../../../shared/puits/moules/dalles'
import type { PropsDuPlateau } from './plateau'

/**
 * Une bande de dalles : on vise la place d'une stèle — d'un toucher sur la
 * bande, ou aux flèches —, puis on la pose. La place visée vit ici ; la règle
 * ne reçoit que la pose entière. Les dalles sont trop étroites pour être des
 * boutons de 44 px à quatorze : ce sont les flèches et « Poser » qu'on touche.
 */
export function PlateauDeDalles({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeDalles, EtatDeDalles, CoupDeDalles>) {
  const [vise, setVise] = useState<number | null>(null)
  const libres = e.d.flatMap((c, i) => (i < e.d.length - 1 && !c && !e.d[i + 1] ? [i] : []))
  const bloque = fige || !e.aMoi || !libres.length

  // Un toucher sur la bande vise le joint le plus proche du doigt : la stèle se pose à cheval dessus.
  const toucherLaBande = (ev: React.MouseEvent<HTMLDivElement>) => {
    if (bloque) return
    const r = ev.currentTarget.getBoundingClientRect()
    const joint = Math.round((ev.clientX - r.left) / (r.width / f.dalles))
    const i = Math.min(f.dalles - 1, Math.max(1, joint)) - 1
    if (libres.includes(i)) setVise(i)
    else dire('Pas là : il faut deux dalles voisines encore libres.')
  }
  const deplacer = (pas: number) => {
    const ou = vise === null ? (pas > 0 ? -1 : libres.length) : libres.indexOf(vise)
    setVise(libres[(ou + pas + libres.length) % libres.length] ?? null)
  }

  return (
    <div className="pz-dl">
      <div className="pz-dl-bande" style={{ gridTemplateColumns: `repeat(${f.dalles}, minmax(0, 1fr))` }} onClick={toucherLaBande} aria-hidden="true">
        {e.d.map((_, i) => (
          <i key={i} className="pz-dl-dalle" style={{ gridColumn: i + 1 }} />
        ))}
        {e.poses.map(([i, qui]) => (
          <i key={`s${i}`} className={qui === 1 ? 'pz-dl-stele pz-dl-moi' : 'pz-dl-stele pz-dl-lui'} style={{ gridColumn: `${i + 1} / span 2` }} />
        ))}
        {vise !== null && <i className="pz-dl-stele pz-dl-vise" style={{ gridColumn: `${vise + 1} / span 2` }} />}
      </div>
      <p className="pz-dl-legende" aria-hidden="true">
        <span><i className="pz-dl-pastille pz-dl-moi" />toi</span>
        <span><i className="pz-dl-pastille pz-dl-lui" />le Sphinx</span>
      </p>
      <p className="pz-dl-dit" aria-live="polite">
        {vise === null ? `${f.dalles} dalles. Touche la bande, ou les flèches, pour viser.` : `Stèle visée : dalles ${vise + 1} et ${vise + 2}.`}
      </p>
      <div className="pz-dl-gestes">
        <button type="button" className="pz-bouton" aria-label="Viser plus à gauche" disabled={bloque} onClick={() => deplacer(-1)}>
          ◀
        </button>
        <button type="button" className="pz-bouton" disabled={bloque || vise === null} onClick={() => vise !== null && agir({ pose: vise })}>
          Poser la stèle
        </button>
        <button type="button" className="pz-bouton" aria-label="Viser plus à droite" disabled={bloque} onClick={() => deplacer(1)}>
          ▶
        </button>
      </div>
    </div>
  )
}
