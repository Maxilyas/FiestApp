import { useCallback, useRef, useState, type ReactNode } from 'react'
import type { Niveau } from '../../../../shared/puits/socle'
import { DessinDeMoule } from './plateaux/glyphes'

// Les petites pièces que les écrans du puits partagent : le dessin d'un moule,
// les losanges d'une difficulté, les étoiles d'une énigme résolue, le geste
// collé au bas du cadre.

/**
 * Le geste d'un écran qui peut passer la hauteur du cadre — la fin d'une énigme chargée d'un Divin, d'un légendaire :
 * à sa place tant que l'écran tient, collé au bas du cadre sinon (`.pz-geste`), et c'est alors seulement qu'il prend
 * son voile (`pz-colle`), la nuit fondue au-dessus de lui sur toute la colonne. Toujours posé, le voile assombrissait
 * ce qui le précède sur une fin qui tient ; absent, ce qui défilait sous « Continuer » se lisait de part et d'autre du
 * bouton (le 29 novembre 2026). La pièce `SousLePouce` des autres pages, qui veille l'écran : ici, c'est le cadre
 * (`.pz-haut`) qui défile — sa ligne de collage est son bord du bas, moins sa marge.
 */
export function GesteColle({ children }: { children: ReactNode }) {
  const [colle, setColle] = useState(false)
  const veille = useRef<IntersectionObserver | null>(null)
  const poser = useCallback((el: HTMLDivElement | null) => {
    veille.current?.disconnect()
    veille.current = null
    const cadre = el?.closest('.pz-haut')
    if (!el || !cadre || typeof IntersectionObserver === 'undefined') return
    const ligne = Math.ceil(parseFloat(getComputedStyle(cadre).paddingBottom) || 0) + 1
    veille.current = new IntersectionObserver(([vu]) => setColle(!!vu && vu.intersectionRatio < 1 && vu.boundingClientRect.top > (vu.rootBounds?.top ?? 0)), {
      root: cadre,
      rootMargin: `0px 0px -${ligne}px 0px`,
      threshold: 1,
    })
    veille.current.observe(el)
  }, [])
  return (
    <div ref={poser} className={colle ? 'pz-geste pz-colle' : 'pz-geste'}>
      {children}
    </div>
  )
}

/** Le dessin d'un moule : son icône sur une corde, à l'atelier, au récit (`plateaux/glyphes.tsx`). */
export const Glyphe = DessinDeMoule

/** La difficulté, en cinq losanges : elle se dit aussi en mots. */
export function Points({ niveau }: { niveau: Niveau }) {
  return (
    <span className="pz-points" role="img" aria-label={`difficulté ${niveau} sur 5`}>
      {[1, 2, 3, 4, 5].map(i => (
        <i key={i} className={i <= niveau ? 'pz-plein' : undefined} />
      ))}
    </span>
  )
}

/** Les étoiles d'une énigme résolue : trois, la meilleure façon possible. */
export function EtoilesDuPuits({ n, grandes }: { n: number; grandes?: boolean }) {
  return (
    <span className={grandes ? 'pz-etoiles pz-etoiles-grandes' : 'pz-etoiles'} role="img" aria-label={`${n} étoile${n > 1 ? 's' : ''} sur 3`}>
      {[1, 2, 3].map(i => (
        <svg key={i} viewBox="0 0 24 24" className={i <= n ? 'pz-plein' : undefined} aria-hidden="true">
          <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
        </svg>
      ))}
    </span>
  )
}
