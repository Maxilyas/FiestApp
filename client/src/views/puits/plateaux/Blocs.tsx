import { useEffect, useRef, type CSSProperties } from 'react'
import { Icon, type IconName } from '../../../components/Icon'
import { blocs, caseVoisine, DIRECTIONS, type CoupDeBlocs, type Direction, type EtatDeBlocs, type FicheDeBlocs } from '../../../../../shared/puits/moules/blocs'
import type { PropsDuPlateau } from './plateau'

const FLECHES: Record<Direction, { icone: IconName; nom: string; cote: string }> = {
  h: { icone: 'arrow-up', nom: 'Un pas vers le haut', cote: 'au-dessus de toi' },
  b: { icone: 'arrow-down', nom: 'Un pas vers le bas', cote: 'au-dessous de toi' },
  g: { icone: 'arrow-left', nom: 'Un pas à gauche', cote: 'à ta gauche' },
  d: { icone: 'arrow-right', nom: 'Un pas à droite', cote: 'à ta droite' },
}

// La salle remonte le plateau à chaque coup joué (`key`) : la flèche qu'on venait d'appuyer au clavier, ou au lecteur
// d'écran, perdait le focus à chaque pas, et il fallait la rechercher pour le suivant. Le plateau qui naît juste après
// le lui rend — seulement si elle l'avait, et seulement dans l'instant : jamais il ne le vole à qui est parti ailleurs.
let flecheTenue: { va: Direction; quand: number } | null = null

/** L'explorateur vu d'en haut : le bord de son casque, sa calotte et son ruban — un dessin à nous, pas un emoji. */
function Explorateur() {
  return (
    <svg className="pz-bl-explorateur" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#c4a874" stroke="#4a3620" strokeWidth="1" />
      <circle cx="12" cy="12" r="6.6" fill="#ead9ae" />
      <circle cx="12" cy="12" r="6.6" fill="none" stroke="#7a5428" strokeWidth="1.6" />
      <circle cx="10" cy="9.6" r="2.1" fill="#fff8e6" opacity="0.6" />
    </svg>
  )
}

/**
 * Une salle du tombeau vue de dessus : on y fait un pas en touchant une case
 * voisine de l'explorateur — un bloc qui s'y trouve est poussé devant lui — ou
 * par la croix des quatre flèches, dessous. Rien à tenir en main : chaque
 * toucher est un coup, que la règle accepte ou refuse en mots. Ce qu'un pas
 * permet se lit avant de toucher (le liseré d'or des cases où il mène), un bloc
 * posé sur une dalle s'allume d'or, et le compte des dalles couvertes se dit à
 * l'oreille (`aria-live`).
 */
export function PlateauDeBlocs({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeBlocs, EtatDeBlocs, CoupDeBlocs>) {
  const large = f.large
  const haut = Math.ceil(f.cases.length / large)
  const fleches = useRef<Partial<Record<Direction, HTMLButtonElement | null>>>({})
  useEffect(() => {
    const tenue = flecheTenue
    flecheTenue = null
    if (tenue && !fige && performance.now() - tenue.quand < 1500) fleches.current[tenue.va]?.focus({ preventScroll: true })
  }, [fige])
  // Où mène chaque pas d'ici, et s'il est permis : un pas refusé ne s'annonce pas d'un liseré.
  const versLa = new Map<number, Direction>()
  const permis = new Set<number>()
  for (const va of DIRECTIONS) {
    const c = caseVoisine(f, e.ici, va)
    if (c < 0) continue
    versLa.set(c, va)
    if (blocs.jouer(f, e, { va }).etat) permis.add(c)
  }
  const couvertes = e.blocs.filter(b => f.cases[b] === 'dalle').length
  const toucher = (i: number) => {
    const va = versLa.get(i)
    if (va) return agir({ va })
    dire(i === e.ici ? 'C’est toi. Touche une case voisine pour y faire un pas.' : 'Un pas à la fois : touche une case voisine de la tienne.')
  }
  const fleche = (va: Direction, bouton: HTMLButtonElement) => {
    // Une flèche qui avait le focus (le clavier, le lecteur d'écran, la souris) le retrouvera au plateau suivant.
    flecheTenue = typeof document !== 'undefined' && document.activeElement === bouton ? { va, quand: performance.now() } : null
    agir({ va })
  }
  return (
    <div className="pz-bl" style={{ '--pz-bl-l': large, '--pz-bl-h': haut } as CSSProperties}>
      <div className="pz-bl-salle" role="group" aria-label={`La salle vue de dessus : ${large} colonnes, ${haut} rangées`} style={{ gridTemplateColumns: `repeat(${large}, minmax(0, 1fr))` }}>
        {f.cases.map((sorte, i) => {
          if (sorte === 'mur') return <div key={i} className="pz-bl-case pz-bl-mur" aria-hidden="true" />
          const moi = i === e.ici
          const bloc = e.blocs.includes(i)
          const dalle = sorte === 'dalle'
          const va = versLa.get(i)
          const classes = ['pz-bl-case', 'pz-bl-sol', dalle ? 'pz-bl-dalle' : '', bloc ? (dalle ? 'pz-bl-bloc pz-bl-pose' : 'pz-bl-bloc') : '', moi ? 'pz-bl-moi' : '', permis.has(i) ? 'pz-bl-permis' : ''].filter(Boolean).join(' ')
          const contenu = moi ? (dalle ? 'toi, sur une dalle marquée' : 'toi') : bloc ? (dalle ? 'un bloc posé sur une dalle' : 'un bloc') : dalle ? 'une dalle marquée' : 'le sol'
          return (
            <button key={i} type="button" className={classes} aria-label={`${'abcdefgh'[i % large] ?? ''}${Math.floor(i / large) + 1}, ${contenu}${va ? `, ${FLECHES[va].cote}` : ''}`} disabled={fige} onClick={() => toucher(i)}>
              {moi && <Explorateur />}
            </button>
          )
        })}
      </div>
      <div className="pz-bl-pied pz-geste">
        <p className="pz-bl-compte" aria-live="polite">
          <span>Dalles couvertes</span>
          <b>
            {couvertes} sur {e.blocs.length}
          </b>
        </p>
        <div className="pz-bl-croix" role="group" aria-label="Un pas">
          {DIRECTIONS.map(va => (
            <button
              key={va}
              ref={b => { fleches.current[va] = b }}
              type="button"
              className={`pz-bl-fleche pz-bl-fleche-${va}`}
              aria-label={FLECHES[va].nom}
              disabled={fige}
              onClick={ev => fleche(va, ev.currentTarget)}
            >
              <Icon name={FLECHES[va].icone} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
