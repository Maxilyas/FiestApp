import { useState } from 'react'
import type { CoupDeDevinette, DevinetteVu, DevinetteVue } from '../../../../../shared/puits/secrets/devinette'
import type { PropsDuPlateau } from './plateau'

/**
 * Le brouillon d'une réponse, par énigme : la salle remonte le plateau à chaque coup accepté — un pas soufflé en est
 * un —, et la réponse qu'on tapait ne doit pas s'effacer sous le doigt. Une réponse fausse, elle, le vide : l'énigme
 * repart (`tour`).
 */
const BROUILLONS = new Map<string, { tour: number; texte: string }>()

/**
 * Une devinette : ses vers sur un parchemin, ce que le Sphinx a soufflé du mot (une case par lettre, tue ou montrée),
 * et la réponse à taper. Le plateau ne juge rien : il envoie la réponse, le serveur dit juste, brûlant ou faux.
 */
export function PlateauDeDevinette({ f, e, agir, dire, fige }: PropsDuPlateau<DevinetteVue, DevinetteVu, CoupDeDevinette>) {
  const [texte, setTexteVu] = useState(() => {
    const b = BROUILLONS.get(f.id)
    return b && b.tour === e.tour ? b.texte : ''
  })
  const setTexte = (t: string) => {
    BROUILLONS.set(f.id, { tour: e.tour, texte: t })
    setTexteVu(t)
  }
  const clos = fige || e.propose !== undefined
  const repondre = () => {
    if (clos) return
    if (!texte.trim()) return dire('Écris d’abord ta réponse.')
    agir({ repond: texte })
  }
  const lettres = e.forme?.filter(l => l === null || /\p{L}|\p{N}/u.test(l)).length ?? 0
  return (
    <div className="pz-dv">
      <blockquote className="pz-dv-vers">
        {f.vers.map((v, i) => (
          <p key={i}>{v}</p>
        ))}
      </blockquote>
      {e.forme && (
        // Ce que l'œil lit en cases se dit au lecteur d'écran en mots, dans le paragraphe même : un `aria-label` sur un
        // simple paragraphe n'est pas lu, et ses cases cachées le laissaient vide (Hugo, la tablée du 30 novembre 2026).
        <p className="pz-dv-forme">
          <span className="sr-only">{`Le mot, ${lettres} lettres : ${e.forme.map(l => (l === null ? 'une cachée' : /\s/.test(l) ? 'un espace' : l)).join(', ')}.`}</span>
          {e.forme.map((l, i) =>
            l === null ? <span key={i} className="pz-dv-trou" aria-hidden="true" /> : /\s/.test(l) ? <span key={i} className="pz-dv-blanc" aria-hidden="true" /> : <span key={i} className="pz-dv-lettre" aria-hidden="true">{l}</span>,
          )}
          <small aria-hidden="true">{lettres} lettres</small>
        </p>
      )}
      {/* La réponse, collée au bas de l'écran tant que les vers dépassent (`pz-geste`) : un long poème la poussait sous le Sphinx. */}
      <div className="pz-geste pz-dv-reponse">
        <input
          className="pz-dv-champ"
          type="text"
          value={texte}
          placeholder="Ta réponse"
          aria-label="Ta réponse à la devinette"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="send"
          maxLength={40}
          disabled={clos}
          onChange={ev => setTexte(ev.target.value)}
          onKeyDown={ev => {
            if (ev.key === 'Enter') {
              ev.preventDefault()
              repondre()
            }
          }}
        />
        <button type="button" className="pz-bouton" disabled={clos} onClick={repondre}>
          Répondre
        </button>
      </div>
    </div>
  )
}
