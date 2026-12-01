import type { CSSProperties } from 'react'
import { erreursDesAstres, type CoupDAstres, type EtatDAstres, type FicheDAstres } from '../../../../../shared/puits/moules/astres'
import type { PropsDuPlateau } from './plateau'

/** Le soleil de Rê : un disque d'or et ses rayons. */
function Soleil() {
  return (
    <svg className="pz-as-astre" viewBox="0 0 24 24" aria-hidden="true">
      <g stroke="#f2c94c" strokeWidth="2" strokeLinecap="round">
        <path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M4.8 19.2l2.1-2.1M17.1 6.9l2.1-2.1" />
      </g>
      <circle cx="12" cy="12" r="5.6" fill="#f2c94c" stroke="#9c6b14" strokeWidth="1" />
    </svg>
  )
}
/** La lune de Khonsou : un croissant d'argent. */
function Lune() {
  return (
    <svg className="pz-as-astre" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15.5 3.2a9 9 0 1 0 5.3 13.6A7.4 7.4 0 0 1 15.5 3.2Z" fill="#c9d6f2" stroke="#56688f" strokeWidth="1" />
    </svg>
  )
}

const SUIVANT: Record<string, 'S' | 'L' | '.'> = { '.': 'S', S: 'L', L: '.' }
const DIT: Record<string, string> = { '.': 'vide', S: 'un soleil', L: 'une lune' }

/**
 * Le jour et la nuit : la grille, ses astres donnés (sur la pierre), ceux qu'on
 * pose (un toucher les fait tourner : soleil, lune, vide), et entre deux cases
 * le lien qui les veut pareilles ou contraires. Ce qui ne tient pas s'entoure de
 * rouge : rien n'est refusé, l'œil voit où ça coince.
 */
export function PlateauDAstres({ f, e, agir, fige }: PropsDuPlateau<FicheDAstres, EtatDAstres, CoupDAstres>) {
  const n = f.cote
  const faux = erreursDesAstres(f, e.cases)
  const lettre = (c: number) => `${'abcdefgh'[c % n] ?? ''}${Math.floor(c / n) + 1}`
  return (
    <div className="pz-as" style={{ '--pz-as-n': n } as CSSProperties}>
      {/* Une piste par case, une par joint (4 px) : le lien de deux cases se pose sur le leur. Le nombre de pistes se
          compte ici — un `calc()` dans un `repeat()` n'est pas lu partout. */}
      <div
        className="pz-as-ciel"
        role="group"
        aria-label={`Le ciel, ${n} cases sur ${n}`}
        style={{ gridTemplateColumns: `repeat(${n - 1}, minmax(0, var(--pz-as-c)) 4px) minmax(0, var(--pz-as-c))`, gridTemplateRows: `repeat(${n - 1}, auto 4px) auto` }}
      >
        {[...e.cases].map((a, c) => {
          const donne = f.donnes[c] !== '.'
          const classes = ['pz-as-case', donne ? 'pz-as-donne' : '', faux.has(c) ? 'pz-as-faux' : ''].filter(Boolean).join(' ')
          return (
            <button
              key={c}
              type="button"
              className={classes}
              style={{ gridColumn: (c % n) * 2 + 1, gridRow: Math.floor(c / n) * 2 + 1 }}
              aria-label={`${lettre(c)}, ${DIT[a]}${donne ? ', donné' : ''}${faux.has(c) ? ', ne tient pas' : ''}`}
              disabled={fige || donne}
              onClick={() => agir({ case: c, met: SUIVANT[a]! })}
            >
              {a === 'S' ? <Soleil /> : a === 'L' ? <Lune /> : null}
            </button>
          )
        })}
        {f.liens.map(l => {
          const deCote = l.b === l.a + 1
          const x = l.a % n
          const y = Math.floor(l.a / n)
          return (
            <i
              key={`${l.a}-${l.b}`}
              className={faux.has(l.a) && faux.has(l.b) ? 'pz-as-lien pz-as-lien-faux' : 'pz-as-lien'}
              style={{ gridColumn: deCote ? x * 2 + 2 : x * 2 + 1, gridRow: deCote ? y * 2 + 1 : y * 2 + 2 }}
              aria-label={`${lettre(l.a)} et ${lettre(l.b)} : ${l.egal ? 'pareilles' : 'contraires'}`}
              role="img"
            >
              {l.egal ? '=' : '×'}
            </i>
          )
        })}
      </div>
    </div>
  )
}
