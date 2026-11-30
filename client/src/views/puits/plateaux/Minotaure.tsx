import { useEffect, useRef, type CSSProperties } from 'react'
import { Icon, type IconName } from '../../../components/Icon'
import { DIRECTIONS, minotaure, murEntre, type CoupDuMinotaure, type Direction, type EtatDuMinotaure, type FicheDuMinotaure } from '../../../../../shared/puits/moules/minotaure'
import type { PropsDuPlateau } from './plateau'

const FLECHES: Record<Direction, { icone: IconName; nom: string; cote: string; mur: string }> = {
  h: { icone: 'arrow-up', nom: 'Un pas vers le haut', cote: 'au-dessus de toi', mur: 'en haut' },
  b: { icone: 'arrow-down', nom: 'Un pas vers le bas', cote: 'au-dessous de toi', mur: 'en bas' },
  g: { icone: 'arrow-left', nom: 'Un pas à gauche', cote: 'à ta gauche', mur: 'à gauche' },
  d: { icone: 'arrow-right', nom: 'Un pas à droite', cote: 'à ta droite', mur: 'à droite' },
}
/** Ce qu'un pas du Minotaure est, dit comme on le voit : il va vers la gauche, vers le bas. */
const SES_PAS: Record<Direction, string> = { h: 'vers le haut', b: 'vers le bas', g: 'à gauche', d: 'à droite' }

// La salle remonte le plateau à chaque coup joué (`key`) : la flèche qu'on venait d'appuyer au clavier, ou au lecteur
// d'écran, perdait le focus à chaque pas (le même piège qu'aux blocs du tombeau). Le plateau qui naît juste après le lui
// rend — seulement si elle l'avait, et seulement dans l'instant.
let toucheTenue: { va: Direction | 'reste'; quand: number } | null = null

/** Thésée vu d'en haut : son casque à crête, d'or — un dessin à nous, pas un emoji. */
function Thesee() {
  return (
    <svg className="pz-mi-pion" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#e9c66f" stroke="#4a3620" strokeWidth="1" />
      <circle cx="12" cy="12" r="6.2" fill="#c9962e" />
      <rect x="10.6" y="2.4" width="2.8" height="19.2" rx="1.4" fill="#8f2b1c" />
      <circle cx="9.6" cy="9" r="1.8" fill="#fff6dc" opacity="0.55" />
    </svg>
  )
}

/** Le Minotaure vu d'en haut : une tête sombre et ses deux cornes. */
function LeMinotaure() {
  return (
    <svg className="pz-mi-pion" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4.5 9.5C2.2 8.7 1.4 5.8 2.4 3.6c.5 2.2 2.2 3.3 4.4 3.4Zm15 0c2.3-.8 3.1-3.7 2.1-5.9-.5 2.2-2.2 3.3-4.4 3.4Z" fill="#efe3c6" stroke="#3a2a1c" strokeWidth="0.8" />
      <circle cx="12" cy="13" r="8.6" fill="#5a2418" stroke="#1c0c08" strokeWidth="1" />
      <ellipse cx="12" cy="16.2" rx="4.4" ry="3.1" fill="#7c3a29" />
      <circle cx="10.4" cy="16.4" r="0.9" fill="#1c0c08" />
      <circle cx="13.6" cy="16.4" r="0.9" fill="#1c0c08" />
      <circle cx="8.8" cy="10.4" r="1.3" fill="#f2c94c" />
      <circle cx="15.2" cy="10.4" r="1.3" fill="#f2c94c" />
    </svg>
  )
}

/** La direction d'une case à sa voisine. */
function versOu(f: FicheDuMinotaure, de: number, a: number): Direction {
  if (a === de - f.large) return 'h'
  if (a === de + f.large) return 'b'
  return a < de ? 'g' : 'd'
}

/** Ce que le Minotaure vient de faire, en mots : c'est ce qu'il faut voir pour le piéger, et ce que l'oreille entend. */
function ceQuIlAFait(f: FicheDuMinotaure, e: EtatDuMinotaure): string {
  if (e.t < 0) return 'Tu es sorti.'
  if (e.trace.length < 2) return e.t === f.thesee && e.m === f.minotaure ? 'Il t’attend.' : 'Il n’a pas bougé.'
  const pas = e.trace.slice(1).map((c, i) => SES_PAS[versOu(f, e.trace[i]!, c)])
  return pas.length === 1 ? `Il a fait un pas, ${pas[0]}, puis un mur l’a arrêté.` : `Il a fait deux pas : ${pas[0]}, puis ${pas[1]}.`
}

/**
 * Le labyrinthe vu de dessus : ses murs sur les arêtes des cases, la porte d'or
 * au bord, toi et le Minotaure. On fait un pas en touchant une case voisine, ou
 * par la croix des flèches ; « Attendre » le laisse venir. Rien à tenir en main :
 * chaque toucher est un coup. Ce qu'il vient de faire se lit sous le
 * labyrinthe, et ses traces restent sur les dalles qu'il a traversées : pour le
 * piéger, il faut le voir venir.
 */
export function PlateauDuMinotaure({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDuMinotaure, EtatDuMinotaure, CoupDuMinotaure>) {
  const { large, haut } = f
  const touches = useRef<Partial<Record<Direction | 'reste', HTMLButtonElement | null>>>({})
  useEffect(() => {
    const tenue = toucheTenue
    toucheTenue = null
    if (tenue && !fige && performance.now() - tenue.quand < 1500) touches.current[tenue.va]?.focus({ preventScroll: true })
  }, [fige])
  const dehors = e.t < 0
  // Où mène chaque pas d'ici, et s'il est permis : un pas refusé ne s'annonce pas d'un liseré.
  const versLa = new Map<number, Direction>()
  const permis = new Set<number>()
  if (!dehors) {
    for (const va of DIRECTIONS) {
      if (murEntre(f, e.t, va)) continue
      const c = va === 'h' ? e.t - large : va === 'b' ? e.t + large : va === 'g' ? e.t - 1 : e.t + 1
      versLa.set(c, va)
      if (minotaure.jouer(f, e, { va }).etat) permis.add(c)
    }
  }
  const surLaPorte = !dehors && e.t === f.porte.case
  const toucher = (i: number) => {
    const va = versLa.get(i)
    if (va) return agir({ va })
    if (i === e.t) {
      if (surLaPorte) return agir({ va: f.porte.cote })
      return dire('C’est toi. Touche une case voisine, ou « Attendre ».')
    }
    dire('Un pas à la fois : touche une case voisine de la tienne.')
  }
  const jouer = (va: Direction | 'reste', bouton: HTMLButtonElement) => {
    // Un bouton qui avait le focus (le clavier, le lecteur d'écran) le retrouvera au plateau suivant.
    toucheTenue = typeof document !== 'undefined' && document.activeElement === bouton ? { va, quand: performance.now() } : null
    agir({ va })
  }
  const passe = new Set(e.trace.filter(c => c !== e.m))
  return (
    <div className="pz-mi" style={{ '--pz-mi-l': large, '--pz-mi-h': haut } as CSSProperties}>
      <div className="pz-mi-laby" role="group" aria-label={`Le labyrinthe vu de dessus : ${large} colonnes, ${haut} rangées`} style={{ gridTemplateColumns: `repeat(${large}, minmax(0, 1fr))` }}>
        {Array.from({ length: large * haut }, (_, i) => {
          const moi = i === e.t
          const lui = i === e.m
          const porte = i === f.porte.case
          const murs = DIRECTIONS.filter(d => murEntre(f, i, d) && !(porte && d === f.porte.cote))
          const va = versLa.get(i)
          const classes = [
            'pz-mi-case',
            ...murs.map(d => `pz-mi-m${d}`),
            porte ? `pz-mi-porte pz-mi-porte-${f.porte.cote}` : '',
            moi ? 'pz-mi-moi' : '',
            lui ? 'pz-mi-lui' : '',
            passe.has(i) ? 'pz-mi-trace' : '',
            permis.has(i) ? 'pz-mi-permis' : '',
          ].filter(Boolean).join(' ')
          const qui = moi && lui ? 'toi et le Minotaure' : moi ? 'toi' : lui ? 'le Minotaure' : passe.has(i) ? 'ses traces' : 'le sol'
          const dits = [
            `${'abcdefg'[i % large] ?? ''}${Math.floor(i / large) + 1}, ${qui}`,
            porte ? `la porte, ${FLECHES[f.porte.cote].mur}` : '',
            murs.length ? `mur ${murs.map(d => FLECHES[d].mur).join(', ')}` : '',
            va ? FLECHES[va].cote : '',
            moi && surLaPorte ? 'touche pour sortir' : '',
          ].filter(Boolean)
          return (
            <button key={i} type="button" className={classes} aria-label={dits.join(' ; ')} disabled={fige} onClick={() => toucher(i)}>
              {lui ? <LeMinotaure /> : moi ? <Thesee /> : null}
            </button>
          )
        })}
      </div>
      <div className="pz-mi-pied pz-geste">
        <button
          ref={b => { touches.current.reste = b }}
          type="button"
          className="pz-mi-attendre"
          disabled={fige || dehors}
          onClick={ev => jouer('reste', ev.currentTarget)}
        >
          <Icon name="clock" />
          Attendre
        </button>
        <div className="pz-mi-croix" role="group" aria-label="Un pas">
          {DIRECTIONS.map(va => (
            <button
              key={va}
              ref={b => { touches.current[va] = b }}
              type="button"
              className={`pz-mi-fleche pz-mi-fleche-${va}`}
              aria-label={surLaPorte && va === f.porte.cote ? 'Sortir par la porte' : FLECHES[va].nom}
              disabled={fige || dehors}
              onClick={ev => jouer(va, ev.currentTarget)}
            >
              <Icon name={FLECHES[va].icone} />
            </button>
          ))}
        </div>
        <p className="pz-mi-dit" aria-live="polite">
          {ceQuIlAFait(f, e)}
        </p>
      </div>
    </div>
  )
}
