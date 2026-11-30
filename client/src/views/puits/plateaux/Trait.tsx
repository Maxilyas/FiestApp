import { useEffect, useId, useState } from 'react'
import { plumesDe, traitsLibres, boutDuTrait, type CoupDeTrait, type EtatDeTrait, type FicheDeTrait } from '../../../../../shared/puits/moules/trait'
import type { PropsDuPlateau } from './plateau'

/** « 2 », « 2 et 4 », « 1, 2 et 5 » : des numéros de points, dits comme on les lit. */
function enListe(points: readonly number[]): string {
  const n = points.map(p => String(p + 1))
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} et ${n[n.length - 1]}` : (n[0] ?? '')
}

/**
 * La figure en mots, pour qui ne la voit pas : quel point est relié auxquels. Le dessin se tait au lecteur d'écran, et
 * Hugo n'entendait que « Point 1 » à « Point 5 » sans savoir lesquels se joignaient (la tablée du 30 novembre 2026).
 */
export function figureEnMots(f: FicheDeTrait): string {
  return f.points
    .map((_, p) => {
      const relies = f.traits.flatMap(t => (t[0] === p ? [t[1]] : t[1] === p ? [t[0]] : [])).sort((a, b) => a - b)
      return relies.length ? `Le point ${p + 1} est relié ${relies.length > 1 ? 'aux points' : 'au point'} ${enListe(relies)}.` : `Le point ${p + 1} n’est relié à rien.`
    })
    .join(' ')
}

/** Ce qu'un point dit de lui : son numéro, puis où l'on peut encore aller depuis lui. */
export function pointEnMots(f: FicheDeTrait, e: EtatDeTrait, p: number): string {
  const libres = traitsLibres(f, e, p)
    .map(k => boutDuTrait(f, k, p))
    .sort((a, b) => a - b)
  return libres.length ? `Point ${p + 1} : libre vers ${libres.length > 1 ? 'les points' : 'le point'} ${enListe(libres)}` : `Point ${p + 1} : tous ses traits sont tracés`
}

/** Le dernier trait tracé, dit une fois : d'où à où quand la plume y est encore, sinon entre quels points. */
export function dernierTraitEnMots(f: FicheDeTrait, e: EtatDeTrait): string {
  const k = e.faits[e.faits.length - 1]
  if (k === undefined) return ''
  const [a, b] = f.traits[k]!
  const de = e.fin === null ? null : e.fin === a ? b : e.fin === b ? a : null
  const trace = de === null ? `Trait entre le point ${a + 1} et le point ${b + 1}` : `Trait du point ${de + 1} au point ${boutDuTrait(f, k, de) + 1}`
  return `${trace}. ${e.faits.length} sur ${f.traits.length}.${e.fin === null && e.faits.length < f.traits.length ? ' Ton doigt est levé.' : ''}`
}

/**
 * Une figure à tracer d’un seul trait. Le point où l’on pose le doigt pour
 * partir vit ici ; la règle ne reçoit que le trait tracé, d’un point à un autre,
 * et déduit de lui où est la plume. Les traits tracés passent à l’or, dessinés
 * en dernier pour que l’or recouvre la pierre aux croisements.
 */
export function PlateauDeTrait({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeTrait, EtatDeTrait, CoupDeTrait>) {
  const [depart, setDepart] = useState<number | null>(null)
  const idDeLaFigure = useId()
  // Le trait tracé se dit au lecteur d'écran. Le plateau se remonte à chaque coup (`key={rang}`, `Salle`) : la région
  // naît vide et se remplit après, sans quoi une région qui apparaît avec son texte n'est pas toujours lue.
  const [dit, setDit] = useState('')
  useEffect(() => setDit(dernierTraitEnMots(f, e)), []) // eslint-disable-line react-hooks/exhaustive-deps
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
      <div className="pz-tt-figure" role="group" aria-label={`Une figure de ${f.points.length} points et ${f.traits.length} traits`} aria-describedby={idDeLaFigure}>
        <p id={idDeLaFigure} className="sr-only">
          {figureEnMots(f)}
        </p>
        <p className="sr-only" aria-live="polite">
          {dit}
        </p>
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
              // Où l'on peut encore aller depuis lui : le dessin se tait, l'oreille entend le chemin.
              aria-label={pointEnMots(f, e, p)}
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
