import { useState } from 'react'
import { phraseDePuce, texteDIndice, type CoupDeGrille, type GrilleVu, type GrilleVue } from '../../../../../shared/puits/secrets/grille'
import type { PropsDuPlateau } from './plateau'

type Choix = (number | null)[][]

// Les puces posées survivent à une réponse fausse : la salle remonte le plateau à chaque coup accepté, et sans cette
// mémoire une vérification manquée effacerait tout le brouillon du joueur.
const NOTES = new Map<string, Choix>()

/**
 * Qui fait quoi : pour chaque personnage, une puce par rangée. Les puces posées
 * vivent ici, jusqu'à « Vérifier », qui rend la répartition entière : le
 * serveur la juge, le plateau ne connaît pas la bonne. Une puce posée se dit
 * par `aria-pressed` ; le nom d'une puce, le personnage et sa valeur, ne change pas.
 */
export function PlateauDeGrille({ f, e, agir, dire, fige }: PropsDuPlateau<GrilleVue, GrilleVu, CoupDeGrille>) {
  const [choix, setChoix] = useState<Choix>(() => NOTES.get(f.id)?.map(r => r.slice()) ?? [0, 1].map(() => f.gens.map(() => null)))
  const clos = fige || e.propose !== null
  const toucher = (s: number, p: number, v: number) => {
    const suite = choix.map(l => l.slice())
    // Toucher une puce déjà posée la retire ; une valeur déjà donnée à un autre lui est reprise.
    if (suite[s]![p] === v) suite[s]![p] = null
    else {
      suite[s] = suite[s]!.map(x => (x === v ? null : x))
      suite[s]![p] = v
    }
    NOTES.set(f.id, suite)
    setChoix(suite)
  }
  const verifier = () => {
    if (choix.some(l => l.includes(null))) return dire('Il reste des cases vides.')
    agir({ choix: choix as number[][] })
  }
  return (
    <div className="pz-gi">
      {/* Numérotés : l'explication renvoie à « l'indice 3 ». */}
      <ol className="pz-gi-ind">
        {f.indices.map((i, k) => (
          <li key={k}>
            <b aria-hidden="true">{k + 1}</b>
            <span>{texteDIndice(f, i)}</span>
          </li>
        ))}
      </ol>
      {f.gens.map((nom, p) => (
        <div key={p} className="pz-gi-qui">
          <b>{nom}</b>
          <div className="pz-gi-puces">
            {[0, 1].map(s => (
              <div key={s} className={s ? 'pz-gi-rang pz-gi-s1' : 'pz-gi-rang'} role="group" aria-label={`${nom} : ${f.series[s]!.nom}`}>
                {f.series[s]!.valeurs.map((va, w) => {
                  const pris = choix[s]![p] === w
                  return (
                    <button
                      key={w}
                      type="button"
                      className={pris ? 'pz-gi-p pz-gi-pris' : choix[s]!.includes(w) ? 'pz-gi-p pz-gi-ailleurs' : 'pz-gi-p'}
                      aria-label={phraseDePuce(f, p, s, w)}
                      aria-pressed={pris}
                      disabled={clos}
                      onClick={() => toucher(s, p, w)}
                    >
                      {va.court}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
      {/* Collé au bas de l'écran tant que la grille dépasse : il passait sous le Sphinx en 360 × 640. */}
      <button type="button" className="pz-bouton pz-geste" disabled={clos} onClick={verifier}>
        Vérifier
      </button>
    </div>
  )
}
