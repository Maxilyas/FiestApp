// Les figures de l'ennemi, que l'Invasion montre partout où l'on se bat — sur
// la carte, sur l'écran d'un territoire, pendant l'assaut, dans le tutoriel :
// « j'aimerais pouvoir me projeter sur qui je combats ! » (le propriétaire, le
// 6 décembre 2026). Peintes (`invasion-peinte.ts`), ou, tant qu'elles ne sont
// pas livrées, une forme à leurs couleurs à la même place.

import type { CSSProperties } from 'react'
import { INVASION_PEINTE } from './invasion-peinte'

/** Qui tient un territoire : le vaisseau-mère au bout, un Colosse sur un bastion, des Amnésiens ailleurs. */
export type Occupant = 'amnesien' | 'colosse' | 'vaisseau'

export function FigureDeLInvasion({ qui, className, style }: { qui: Occupant; className?: string; style?: CSSProperties }) {
  const p = INVASION_PEINTE?.[qui]
  const classes = `inv-figure inv-figure-${qui}${p ? '' : ' inv-figure-forme'}${className ? ` ${className}` : ''}`
  // Sa place se réserve à son rapport : l'image qui arrive ne pousse rien.
  return p ? (
    <img className={classes} style={{ aspectRatio: `1 / ${p.rapport}`, ...style }} src={p.src} alt="" draggable={false} />
  ) : (
    <span className={classes} style={style} aria-hidden="true" />
  )
}
