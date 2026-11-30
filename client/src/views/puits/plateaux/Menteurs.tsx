import { LOIS_DES_MENTEURS, paroleDeMenteur, type CoupDeMenteurs, type MenteursVu, type MenteursVue } from '../../../../../shared/puits/secrets/menteurs'
import type { PropsDuPlateau } from './plateau'

/**
 * Les suspects, chacun avec ce qu'il dit. On accuse d'un toucher, et le serveur
 * juge : le plateau ne connaît pas le coupable. Qui est accusé se dit par
 * `aria-pressed` — le nom d'un bouton, le suspect et ses paroles, ne change pas.
 */
export function PlateauDeMenteurs({ f, e, agir, fige }: PropsDuPlateau<MenteursVue, MenteursVu, CoupDeMenteurs>) {
  const clos = fige || e.accuse !== null
  return (
    <div className="pz-me">
      <p className="pz-me-loi">
        {LOIS_DES_MENTEURS[f.loi]}
        <span>{f.question}</span>
      </p>
      {f.gens.map((nom, i) => (
        <button
          key={i}
          type="button"
          className={e.accuse === i ? 'pz-me-qui pz-me-accuse' : 'pz-me-qui'}
          aria-label={`Accuser ${nom}, qui dit : ${f.paroles[i]!.map(d => paroleDeMenteur(f, i, d)).join(' ')}`}
          aria-pressed={e.accuse === i}
          disabled={clos}
          onClick={() => agir({ accuse: i })}
        >
          <b>{nom}</b>
          <span>
            {f.paroles[i]!.map((d, k) => (
              <span key={k}>« {paroleDeMenteur(f, i, d)} »</span>
            ))}
          </span>
        </button>
      ))}
      {/* Plus de « tu n’as qu’un essai » : on accuse autant qu'on veut (le 30 novembre 2026). Le compteur dit, à une corde, ce
          qu'il reste pour descendre. */}
      <p className="pz-me-geste">Touche qui tu accuses.</p>
    </div>
  )
}
