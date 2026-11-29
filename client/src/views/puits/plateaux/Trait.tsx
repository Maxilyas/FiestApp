import { useState } from 'react'
import { plumesDe, traitsLibres, boutDuTrait, type CoupDeTrait, type EtatDeTrait, type FicheDeTrait } from '../../../../../shared/puits/moules/trait'
import type { PropsDuPlateau } from './plateau'

/**
 * Une figure à tracer d’un seul trait. Le point où l’on pose le doigt pour
 * partir vit ici ; la règle ne reçoit que le trait tracé, d’un point à un autre,
 * et déduit de lui où est la plume. Les traits tracés passent à l’or, dessinés
 * en dernier pour que l’or recouvre la pierre aux croisements.
 */
export function PlateauDeTrait({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeTrait, EtatDeTrait, CoupDeTrait>) {
  const [depart, setDepart] = useState<number | null>(null)
  const ici = e.fin ?? depart
  const ordre = f.traits.map((_, k) => k).sort((a, b) => Number(e.faits.includes(a)) - Number(e.faits.includes(b)))
  const voisins = ici === null ? [] : traitsLibres(f, e, ici).map(k => boutDuTrait(f, k, ici))

  const toucher = (p: number) => {
    if (e.fin !== null) {
      if (p === e.fin) return dire('Ton doigt est déjà là : va vers un point voisin.')
      return agir({ trait: [e.fin, p] })
    }
    if (depart === null) {
      if (e.plume >= plumesDe(f)) return dire('Plus de levée : tu ne peux plus repartir.')
      if (!traitsLibres(f, e, p).length) return dire('Plus aucun trait ne part de ce point.')
      return setDepart(p)
    }
    if (p === depart) return setDepart(null)
    agir({ trait: [depart, p] })
  }

  const levees = e.fin === null ? e.plume : e.plume - 1
  return (
    <div className="pz-tt">
      <div className="pz-tt-figure" role="group" aria-label={`Une figure de ${f.points.length} points et ${f.traits.length} traits`}>
        <div className="pz-tt-zone">
          <svg className="pz-tt-traits" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {ordre.map(k => {
              const [[x1, y1], [x2, y2]] = f.traits[k]!.map(p => f.points[p]!) as [readonly [number, number], readonly [number, number]]
              return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} className={e.faits.includes(k) ? 'pz-tt-fait' : undefined} />
            })}
          </svg>
          {f.points.map(([x, y], p) => (
            <button
              key={p}
              type="button"
              className={['pz-tt-point', p === ici ? 'pz-tt-ici' : '', voisins.includes(p) ? 'pz-tt-voisin' : '', traitsLibres(f, e, p).length ? '' : 'pz-tt-clos'].filter(Boolean).join(' ')}
              style={{ left: `${x}%`, top: `${y}%` }}
              aria-label={`Point ${p + 1}`}
              aria-pressed={p === ici}
              disabled={fige}
              onClick={() => toucher(p)}
            />
          ))}
        </div>
      </div>
      <div className="pz-tt-pied">
        {f.levees ? (
          <p>
            Levées : <b>{`${levees} sur ${f.levees}`}</b>
            {e.fin === null && e.plume > 0 && <span className="pz-tt-leve"> · repars d’où tu veux</span>}
          </p>
        ) : (
          <p>{ici === null ? 'Pose ton doigt sur un point.' : 'Sans lever le doigt, sans repasser.'}</p>
        )}
        {/* Le doute est offert à chaque figure : s’il ne paraissait que sur l’impossible, il la dénoncerait. */}
        <button type="button" className="pz-lien" disabled={fige} onClick={() => agir({ impossible: true })}>
          C’est impossible
        </button>
      </div>
    </div>
  )
}
