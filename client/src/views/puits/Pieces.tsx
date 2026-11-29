import type { Niveau } from '../../../../shared/puits/socle'
import { DessinDeMoule } from './plateaux/glyphes'

// Les petites pièces que les écrans du puits partagent : le dessin d'un moule,
// les losanges d'une difficulté, les étoiles d'une énigme résolue.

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
