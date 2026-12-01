import { useEffect, useRef, type CSSProperties } from 'react'
import { Icon, type IconName } from '../../../components/Icon'
import { DIRECTIONS, gardiens, placeDuGardien, regardDuGardien, type CoupDesGardiens, type Direction, type EtatDesGardiens, type FicheDesGardiens } from '../../../../../shared/puits/moules/gardiens'
import type { PropsDuPlateau } from './plateau'

const FLECHES: Record<Direction, { icone: IconName; nom: string; cote: string }> = {
  h: { icone: 'arrow-up', nom: 'Un pas vers le haut', cote: 'au-dessus de toi' },
  b: { icone: 'arrow-down', nom: 'Un pas vers le bas', cote: 'au-dessous de toi' },
  g: { icone: 'arrow-left', nom: 'Un pas à gauche', cote: 'à ta gauche' },
  d: { icone: 'arrow-right', nom: 'Un pas à droite', cote: 'à ta droite' },
}

// Le bouton qu'on venait d'appuyer retrouve le focus au plateau suivant (la salle le remonte à chaque coup) : le même
// piège qu'aux blocs du tombeau et au labyrinthe.
let toucheTenue: { va: Direction | 'reste'; quand: number } | null = null

/** L'explorateur vu d'en haut : son casque. */
function Explorateur() {
  return (
    <svg className="pz-ga-pion" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#c4a874" stroke="#4a3620" strokeWidth="1" />
      <circle cx="12" cy="12" r="6.4" fill="#ead9ae" stroke="#7a5428" strokeWidth="1.5" />
    </svg>
  )
}
/** Un gardien d'Anubis : une tête de chacal noire et ses oreilles dressées. */
function Gardien() {
  return (
    <svg className="pz-ga-pion" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3.5 8.6 9h-3L6 3.5Zm12 0L18.4 9h-3L18 3.5Z" fill="#1b1b22" stroke="#c9a24a" strokeWidth="0.8" />
      <circle cx="12" cy="13.5" r="7.5" fill="#1b1b22" stroke="#c9a24a" strokeWidth="1" />
      <circle cx="9.4" cy="12.2" r="1.2" fill="#f2c94c" />
      <circle cx="14.6" cy="12.2" r="1.2" fill="#f2c94c" />
      <path d="M10 17h4" stroke="#c9a24a" strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Les gardiens du tombeau : la salle vue de dessus — ses piliers, l'escalier d'or
 * où l'on sort —, l'explorateur, et les gardiens d'Anubis. La ronde de chacun se
 * lit en pointillés, et la case qu'il regarde (celle où il va) est teintée de
 * rouge : tout est prévisible, il faut le voir venir. Un pas en touchant une case
 * voisine ou par la croix, « Attendre » pour laisser passer.
 */
export function PlateauDesGardiens({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDesGardiens, EtatDesGardiens, CoupDesGardiens>) {
  const { large, haut } = f
  const touches = useRef<Partial<Record<Direction | 'reste', HTMLButtonElement | null>>>({})
  useEffect(() => {
    const tenue = toucheTenue
    toucheTenue = null
    if (tenue && !fige && performance.now() - tenue.quand < 1500) touches.current[tenue.va]?.focus({ preventScroll: true })
  }, [fige])
  const sorti = e.ici === f.sortie
  const places = new Set(f.gardiens.map(g => placeDuGardien(g, e.t)))
  const regards = new Set(f.gardiens.map(g => regardDuGardien(g, e.t)))
  const rondes = new Set(f.gardiens.flatMap(g => g.ronde))
  const versLa = new Map<number, Direction>()
  for (const va of DIRECTIONS) {
    const r = gardiens.jouer(f, e, { va })
    if (r.etat && r.etat.ici !== e.ici) versLa.set(r.etat.ici, va)
  }
  const toucher = (c: number) => {
    const va = versLa.get(c)
    if (va) return agir({ va })
    dire(c === e.ici ? 'C’est toi. Touche une case voisine, ou « Attendre ».' : 'Un pas à la fois : touche une case voisine de la tienne.')
  }
  const jouer = (va: Direction | 'reste', bouton: HTMLButtonElement) => {
    toucheTenue = typeof document !== 'undefined' && document.activeElement === bouton ? { va, quand: performance.now() } : null
    agir({ va })
  }
  return (
    <div className="pz-ga" style={{ '--pz-ga-l': large, '--pz-ga-h': haut } as CSSProperties}>
      <div className="pz-ga-salle" role="group" aria-label={`La salle vue de dessus : ${large} colonnes, ${haut} rangées`} style={{ gridTemplateColumns: `repeat(${large}, minmax(0, 1fr))` }}>
        {Array.from({ length: large * haut }, (_, c) => {
          if (f.piliers.includes(c)) return <div key={c} className="pz-ga-case pz-ga-pilier" aria-hidden="true" />
          const moi = c === e.ici
          const garde = places.has(c)
          const vue = regards.has(c)
          const classes = ['pz-ga-case', c === f.sortie ? 'pz-ga-sortie' : '', rondes.has(c) ? 'pz-ga-ronde' : '', vue ? 'pz-ga-vue' : '', versLa.has(c) && !vue && !garde ? 'pz-ga-permis' : ''].filter(Boolean).join(' ')
          const dits = [
            `${'abcdefg'[c % large] ?? ''}${Math.floor(c / large) + 1}`,
            moi ? 'toi' : garde ? 'un gardien' : c === f.sortie ? 'l’escalier' : 'le sol',
            vue && !garde ? 'un gardien regarde cette case' : '',
            versLa.has(c) ? FLECHES[versLa.get(c)!].cote : '',
          ].filter(Boolean)
          return (
            <button key={c} type="button" className={classes} aria-label={dits.join(', ')} disabled={fige} onClick={() => toucher(c)}>
              {garde ? <Gardien /> : moi ? <Explorateur /> : null}
            </button>
          )
        })}
      </div>
      <div className="pz-ga-pied pz-geste">
        <button ref={b => { touches.current.reste = b }} type="button" className="pz-ga-attendre" disabled={fige || sorti} onClick={ev => jouer('reste', ev.currentTarget)}>
          <Icon name="clock" />
          Attendre
        </button>
        <div className="pz-ga-croix" role="group" aria-label="Un pas">
          {DIRECTIONS.map(va => (
            <button key={va} ref={b => { touches.current[va] = b }} type="button" className={`pz-ga-fleche pz-ga-fleche-${va}`} aria-label={FLECHES[va].nom} disabled={fige || sorti} onClick={ev => jouer(va, ev.currentTarget)}>
              <Icon name={FLECHES[va].icone} />
            </button>
          ))}
        </div>
        <p className="pz-ga-dit">Ils bougent après toi. Le rouge : là où ils regardent.</p>
      </div>
    </div>
  )
}
