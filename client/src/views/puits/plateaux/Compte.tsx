import { useState } from 'react'
import { OPERATIONS, SIGNES, type CoupDuCompte, type EtatDuCompte, type FicheDuCompte, type Operation } from '../../../../../shared/puits/moules/compte'
import type { PropsDuPlateau } from './plateau'

const NOMS: Record<Operation, string> = { '+': 'plus', '-': 'moins', x: 'fois', '/': 'divisé par' }

/**
 * Le compte est bon : le nombre à trouver dans son cartouche, les plaques, les
 * quatre opérations, et les calculs déjà faits. On touche une plaque, une
 * opération, une autre plaque : le coup part. Ce qu'on a choisi avant — la
 * première plaque, l'opération — n'est qu'un choix de l'écran, qu'un second
 * toucher repose ; la règle ne voit que l'opération entière.
 */
export function PlateauDuCompte({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDuCompte, EtatDuCompte, CoupDuCompte>) {
  const [a, setA] = useState<number | null>(null)
  const [op, setOp] = useState<Operation | null>(null)
  const toucherPlaque = (i: number) => {
    if (a === null) return setA(i)
    if (a === i) {
      setA(null)
      return setOp(null)
    }
    if (op === null) return setA(i)
    agir({ a, b: i, op })
  }
  const toucherOperation = (o: Operation) => {
    if (a === null) return dire('Touche d’abord une plaque.')
    setOp(op === o ? null : o)
  }
  const atteint = e.plaques.includes(f.cible)
  return (
    <div className="pz-co2">
      <p className="pz-co2-cible">
        <span>Le compte</span>
        <b>{f.cible}</b>
      </p>
      <div className="pz-co2-plaques" role="group" aria-label="Les plaques">
        {e.plaques.map((x, i) =>
          x == null ? null : (
            <button
              key={i}
              type="button"
              className={[a === i ? 'pz-co2-plaque pz-co2-prise' : 'pz-co2-plaque', x === f.cible ? 'pz-co2-juste' : ''].filter(Boolean).join(' ')}
              aria-pressed={a === i}
              aria-label={`Plaque ${x}`}
              disabled={fige}
              onClick={() => toucherPlaque(i)}
            >
              {x}
            </button>
          ),
        )}
      </div>
      <div className="pz-co2-operations" role="group" aria-label="Les opérations">
        {OPERATIONS.map(o => (
          <button key={o} type="button" className="pz-co2-operation" aria-pressed={op === o} aria-label={NOMS[o]} disabled={fige || atteint} onClick={() => toucherOperation(o)}>
            {SIGNES[o]}
          </button>
        ))}
      </div>
      <p className="pz-co2-en-cours" aria-live="polite">
        {a === null ? 'Touche une plaque.' : op === null ? `${e.plaques[a]} … puis une opération` : `${e.plaques[a]} ${SIGNES[op]} … puis une autre plaque`}
      </p>
      {e.calculs.length > 0 && (
        <ol className="pz-co2-calculs" aria-label="Les calculs faits">
          {e.calculs.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ol>
      )}
    </div>
  )
}
