import { useState, type CSSProperties } from 'react'
import { justes, type CoupDeDessins, type EtatDeDessins, type FicheDeDessins } from '../../../../../shared/puits/moules/dessins'
import type { PropsDuPlateau } from './plateau'

type Outil = 'noircir' | 'croix'
interface Notes {
  croix: readonly number[]
  /** Les noires de l'état où on les a notées : c'est par elles qu'on sait, au retour, si l'énigme a recommencé. */
  noires: readonly number[]
  outil: Outil
}

// Les croix et l'outil en main survivent à un coup : la salle remonte le plateau à chaque case noircie, et sans cette
// mémoire chaque toucher effacerait les croix — et rendrait le pinceau à qui marquait des croix.
const NOTES = new Map<string, Notes>()

/** Combien de cases séparent deux états : un coup en change une, « Recommencer » toutes celles qu'on avait noircies. */
function ecart(a: readonly number[], b: readonly number[]): number {
  const dansA = new Set(a)
  const dansB = new Set(b)
  return a.filter(i => !dansB.has(i)).length + b.filter(i => !dansA.has(i)).length
}

/**
 * Une grille à noircir, ses nombres en haut et à gauche. Un toucher noircit une
 * case, un second la blanchit : chaque toucher est un coup. Les croix — « ici,
 * c'est blanc, j'en suis sûr » — ne sont pas des coups : elles vivent ici, la
 * règle ne les voit pas, et une case marquée ne se noircit pas par mégarde.
 * Une ligne ou une colonne qui dit juste éteint ses nombres. Figée, la grille
 * perd ses traits, et le dessin paraît net. Noire ou non se dit par
 * `aria-pressed` ; le nom d'une case, sa ligne et sa colonne, ne dit que sa croix.
 */
export function PlateauDeDessins({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeDessins, EtatDeDessins, CoupDeDessins>) {
  const [notes, setNotes] = useState<Notes>(() => {
    const avant = NOTES.get(f.id)
    // Un coup — le sien, ou un pas soufflé — change une case : les croix restent. « Recommencer » vide la grille : elles
    // partent avec elle (sauf d'une grille à une seule noire, qu'un coup aurait vidée aussi bien).
    const garde = !!avant && ecart(avant.noires, e.noires) <= 1
    const ici: Notes = { croix: garde ? avant.croix.filter(i => !e.noires.includes(i)) : [], noires: e.noires, outil: avant?.outil ?? 'noircir' }
    NOTES.set(f.id, ici)
    return ici
  })
  const noter = (suite: Notes) => {
    NOTES.set(f.id, suite)
    setNotes(suite)
  }
  const n = f.taille
  const j = justes(f, e)
  const fini = e.noires.length > 0 && j.lignes.every(Boolean) && j.colonnes.every(Boolean)
  const croix = fige ? [] : notes.croix.filter(i => !e.noires.includes(i))

  const toucher = (i: number) => {
    const noire = e.noires.includes(i)
    if (notes.outil === 'croix') {
      // Une croix sur une case noire : c'est qu'elle est blanche. Elle blanchit, et garde sa croix — notée avant le coup,
      // que le plateau remonté la retrouve.
      if (noire) {
        noter({ ...notes, croix: [...croix, i] })
        return agir({ case: i })
      }
      return noter({ ...notes, croix: croix.includes(i) ? croix.filter(k => k !== i) : [...croix, i] })
    }
    if (croix.includes(i)) return dire('Tu l’as marquée d’une croix. Passe aux croix pour l’ôter.')
    agir({ case: i })
  }
  // Quatre nombres sur une ligne de huit ne tiennent pas à côté de cases de 36 pixels en 360 : ils se serrent.
  const serre = f.lignes.some(blocs => blocs.length > 3)
  const nombres = (blocs: readonly number[]) => (blocs.length ? blocs : [0]).map((b, k) => <b key={k}>{b}</b>)

  return (
    <div className={fige ? 'pz-de pz-de-fige' : 'pz-de'}>
      <div
        className={[serre ? 'pz-de-grille pz-de-serre' : 'pz-de-grille', fini ? 'pz-de-paru' : ''].filter(Boolean).join(' ')}
        style={{ '--pz-de-n': n } as CSSProperties}
        role="group"
        aria-label={`Une grille de ${n} cases de côté`}
      >
        <span className="pz-de-coin" aria-hidden="true" />
        {f.colonnes.map((blocs, c) => (
          <span key={`c${c}`} className={j.colonnes[c] ? 'pz-de-haut pz-de-juste' : 'pz-de-haut'}>
            {nombres(blocs)}
          </span>
        ))}
        {f.lignes.flatMap((blocs, r) => [
          <span key={`l${r}`} className={j.lignes[r] ? 'pz-de-gauche pz-de-juste' : 'pz-de-gauche'}>
            {nombres(blocs)}
          </span>,
          ...Array.from({ length: n }, (_, c) => {
            const i = r * n + c
            const noire = e.noires.includes(i)
            const marquee = croix.includes(i)
            return (
              <button
                key={i}
                type="button"
                className={noire ? 'pz-de-case pz-de-noire' : marquee ? 'pz-de-case pz-de-croix' : 'pz-de-case'}
                aria-label={`Ligne ${r + 1}, colonne ${c + 1}${marquee ? ', marquée d’une croix' : ''}`}
                aria-pressed={noire}
                disabled={fige}
                onClick={() => toucher(i)}
              />
            )
          }),
        ])}
        <span className="pz-de-cadre" aria-hidden="true" />
      </div>
      {fige ? (
        fini && <p className="pz-de-montre">C’était {f.montre}.</p>
      ) : (
        // Collé au bas de l'écran tant que la grille dépasse : sur huit cases de côté, en 360 × 640, elle défile.
        <div className="pz-de-outils pz-geste" role="group" aria-label="Ce que fait un toucher">
          {(['noircir', 'croix'] as const).map(outil => (
            <button key={outil} type="button" className="pz-de-outil" aria-pressed={notes.outil === outil} onClick={() => noter({ ...notes, croix, outil })}>
              {outil === 'croix' ? (
                <>
                  <i className="pz-de-x" aria-hidden="true" />
                  Marquer d’une croix
                </>
              ) : (
                <>
                  <i className="pz-de-carre" aria-hidden="true" />
                  Noircir
                </>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
