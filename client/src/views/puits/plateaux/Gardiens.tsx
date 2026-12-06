import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Icon, type IconName } from '../../../components/Icon'
import {
  DIRECTIONS,
  NOMS_DES_GARDIENS,
  gardiens,
  gardiensLa,
  priseDe,
  regardDuGardien,
  type CoupDesGardiens,
  type Direction,
  type EtatDesGardiens,
  type FicheDesGardiens,
  type GardienLa,
  type SorteDeGardien,
} from '../../../../../shared/puits/moules/gardiens'
import type { PropsDuPlateau } from './plateau'

const FLECHES: Record<Direction, { icone: IconName; nom: string; cote: string }> = {
  h: { icone: 'arrow-up', nom: 'Un pas vers le haut', cote: 'au-dessus de toi' },
  b: { icone: 'arrow-down', nom: 'Un pas vers le bas', cote: 'au-dessous de toi' },
  g: { icone: 'arrow-left', nom: 'Un pas à gauche', cote: 'à ta gauche' },
  d: { icone: 'arrow-right', nom: 'Un pas à droite', cote: 'à ta droite' },
}
/** Vers où un gardien regarde, pour l'oreille — et de combien de quarts son dessin tourne, pour l'œil. */
const REGARDS: Record<Direction, { vers: string; quarts: number }> = {
  h: { vers: 'le haut', quarts: 0 },
  d: { vers: 'la droite', quarts: 1 },
  b: { vers: 'le bas', quarts: 2 },
  g: { vers: 'la gauche', quarts: 3 },
}
/**
 * Ce que le Sphinx redit d'un gardien qu'on touche, dans le noir : sa règle en une réplique — deux lignes de sa boîte
 * au plus (`puits-ecran.test.ts`). Ce qu'il fait se voit dans « Montre-moi » (`exemples/Gardiens.tsx`), que « Relire »
 * ramène.
 */
export const REGLES_DES_GARDIENS: Readonly<Record<SorteDeGardien, string>> = {
  rondier: 'Le rondier : sa ronde, et la case devant lui.',
  girouette: 'La girouette : un quart de tour, et toute sa rangée.',
  curieux: 'Le curieux : il vient voir ce qu’il aperçoit, puis rentre.',
}

// Le bouton qu'on venait d'appuyer retrouve le focus au plateau suivant (la salle le remonte à chaque coup) : le même
// piège qu'aux blocs du tombeau et au labyrinthe.
let toucheTenue: { va: Direction | 'reste'; quand: number } | null = null

/** L'explorateur vu d'en haut : son casque. */
export function Explorateur() {
  return (
    <svg className="pz-ga-pion" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#c4a874" stroke="#4a3620" strokeWidth="1" />
      <circle cx="12" cy="12" r="6.4" fill="#ead9ae" stroke="#7a5428" strokeWidth="1.5" />
    </svg>
  )
}
/** Un gardien d'Anubis : une tête de chacal noire et ses oreilles dressées. Celui des salles où tout se voit. */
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
 * Un gardien vu de dessus, dans le noir : **son nez dit vers où il regarde** — c'est tout ce qu'on sait de lui. Une
 * forme et une couleur par sorte, pour qui ne distingue pas les couleurs : le rondier carré et d'or, la girouette ronde
 * à l'œil unique, le curieux en galet mauve, qui s'assombrit quand il a vu quelque chose (son « ! » est à côté, droit).
 */
export function GardienVuDeDessus({ sorte, d, alerte }: Pick<GardienLa, 'sorte' | 'd' | 'alerte'>) {
  const teinte = sorte === 'rondier' ? '#c9a24a' : sorte === 'girouette' ? '#5fd0c0' : '#c79bff'
  return (
    <svg className="pz-ga-pion" viewBox="0 0 24 24" aria-hidden="true">
      <g transform={d ? `rotate(${REGARDS[d].quarts * 90} 12 12)` : undefined}>
        {/* Un rondier qui marque le pas ne regarde nulle part : pas de nez. */}
        {d && <path d="M12 0.4 16 5.4H8Z" fill={teinte} />}
        {sorte === 'girouette' ? (
          <>
            <circle cx="12" cy="12.8" r="7.6" fill="#0f1716" stroke={teinte} strokeWidth="1.4" />
            <ellipse cx="12" cy="10.4" rx="4.6" ry="2.6" fill="#e9fbf7" />
            <circle cx="12" cy="10.4" r="1.4" fill="#0f1716" />
          </>
        ) : (
          <>
            <rect x="4.6" y="5.2" width="14.8" height="14.8" rx={sorte === 'curieux' ? 7 : 4.4} fill={alerte ? '#3a2356' : '#1b1b22'} stroke={teinte} strokeWidth="1.4" />
            <circle cx="9.2" cy="9.8" r="1.4" fill={sorte === 'curieux' ? '#f1e6ff' : '#f2c94c'} />
            <circle cx="14.8" cy="9.8" r="1.4" fill={sorte === 'curieux' ? '#f1e6ff' : '#f2c94c'} />
          </>
        )}
      </g>
    </svg>
  )
}
/** La clé de l'escalier ; `coin` : petite, au coin d'une case qu'un gardien occupe. */
export function Cle({ coin }: { coin?: boolean }) {
  return (
    <svg className={coin ? 'pz-ga-cle pz-ga-cle-coin' : 'pz-ga-cle'} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="8" cy="8" r="5" fill="none" stroke="#f2dfa8" strokeWidth="3" />
      <path d="M12 12l9 9m-4-4l3-3m-6 0l3-3" fill="none" stroke="#f2dfa8" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
/** Un gardien du noir, pour l'oreille : qui il est, vers où il regarde — rien de ce qu'il voit. */
const gardienEnMots = (g: GardienLa): string => `${NOMS_DES_GARDIENS[g.sorte][1]}${g.d ? `, qui regarde vers ${REGARDS[g.d].vers}` : ''}${g.alerte ? ' : il t’a vu, et vient voir' : ''}`

/**
 * Les gardiens du tombeau : la salle vue de dessus — ses piliers, l'escalier d'or où l'on sort —, l'explorateur, et
 * les gardiens d'Anubis. Un pas en touchant une case voisine ou par la croix, « Attendre » pour laisser passer.
 *
 * Deux façons de la montrer, selon la fiche. **Les salles de toujours** : la ronde de chacun en pointillés, la case
 * qu'il regarde teintée de rouge — tout se voit venir. **Dans le noir** (`FicheDesGardiens.noir`, le 6 décembre 2026,
 * le propriétaire : « il faudrait qu'on ne voie pas la détection des gardiens ») : ni pointillés ni rouge — chaque
 * gardien montre son nez, et le toucher fait redire sa règle au Sphinx. Le rouge n'y paraît qu'**une fois pris**, sur
 * ce qui a vu le joueur, le temps que la salle le montre figée (`fige`) : jamais ce qui le verrait.
 */
export function PlateauDesGardiens({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDesGardiens, EtatDesGardiens, CoupDesGardiens>) {
  const { large, haut } = f
  const noir = !!f.noir
  const touches = useRef<Partial<Record<Direction | 'reste', HTMLButtonElement | null>>>({})
  useEffect(() => {
    const tenue = toucheTenue
    toucheTenue = null
    if (tenue && !fige && performance.now() - tenue.quand < 1500) touches.current[tenue.va]?.focus({ preventScroll: true })
  }, [fige])
  // Le curieux qui vient d'apercevoir le joueur se dit aussi à l'oreille : une région vivante naît vide et se remplit
  // après — le plateau se remonte à chaque coup, née pleine elle ne s'annoncerait pas.
  const vientDeVoir = !!e.curieux?.some(s => s.m === 'va' && s.k === e.ici)
  const [annonce, setAnnonce] = useState('')
  useEffect(() => setAnnonce(vientDeVoir && !fige ? 'Le curieux t’a vu : il vient voir.' : ''), [vientDeVoir, fige])
  const sorti = e.ici === f.sortie
  const scelle = e.cle === false
  const la = gardiensLa(f, e)
  const places = new Map(la.map(g => [g.c, g]))
  const prise = noir && fige ? priseDe(f, e) : null
  const regards = noir ? new Set(prise?.vues ?? []) : new Set(f.gardiens.map(g => regardDuGardien(g, e.t)))
  const rondes = noir ? new Set<number>() : new Set(f.gardiens.flatMap(g => g.ronde))
  const versLa = new Map<number, Direction>()
  for (const va of DIRECTIONS) {
    const r = gardiens.jouer(f, e, { va })
    if (r.etat && r.etat.ici !== e.ici) versLa.set(r.etat.ici, va)
  }
  // L'escalier scellé d'à côté : la règle refuse le pas, et c'est elle qui dit pourquoi — le toucher le lui demande.
  const versLEscalier = DIRECTIONS.find(va => {
    const x = (e.ici % large) + (va === 'g' ? -1 : va === 'd' ? 1 : 0)
    const y = Math.floor(e.ici / large) + (va === 'h' ? -1 : va === 'b' ? 1 : 0)
    return x >= 0 && x < large && y >= 0 && y < haut && y * large + x === f.sortie
  })
  const toucher = (c: number) => {
    const garde = places.get(c)
    if (noir && garde) return dire(REGLES_DES_GARDIENS[garde.sorte])
    const va = versLa.get(c) ?? (scelle && c === f.sortie ? versLEscalier : undefined)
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
          const garde = places.get(c)
          const vue = regards.has(c)
          const cle = scelle && c === f.cle
          const classes = [
            'pz-ga-case',
            c === f.sortie ? (scelle ? 'pz-ga-sortie pz-ga-scellee' : 'pz-ga-sortie') : '',
            rondes.has(c) ? 'pz-ga-ronde' : '',
            vue ? 'pz-ga-vue' : '',
            // Dans le noir, une case voisine s'offre même sous un regard : la retenir dirait ce que la salle cache.
            versLa.has(c) && !garde && (noir || !vue) ? 'pz-ga-permis' : '',
          ]
            .filter(Boolean)
            .join(' ')
          const dits = [
            `${'abcdefg'[c % large] ?? ''}${Math.floor(c / large) + 1}`,
            moi ? (e.cle ? 'toi, la clé en main' : 'toi') : garde ? `${noir ? gardienEnMots(garde) : 'un gardien'}${cle ? ', sur la clé' : ''}` : c === f.sortie ? (scelle ? 'l’escalier, scellé' : 'l’escalier') : cle ? 'la clé' : 'le sol',
            !noir && vue && !garde ? 'un gardien regarde cette case' : '',
            prise && vue ? 'c’est par là que tu as été vu' : '',
            versLa.has(c) ? FLECHES[versLa.get(c)!].cote : '',
          ].filter(Boolean)
          return (
            <button key={c} type="button" className={classes} aria-label={dits.join(', ')} disabled={fige} onClick={() => toucher(c)}>
              {garde ? noir ? <GardienVuDeDessus sorte={garde.sorte} d={garde.d} alerte={garde.alerte} /> : <Gardien /> : moi ? <Explorateur /> : cle ? <Cle /> : null}
              {/* Un gardien qui passe sur la clé ne la fait pas oublier : elle reste à son coin. */}
              {garde && cle && <Cle coin />}
              {noir && garde?.alerte && <i className="pz-ga-alerte" aria-hidden="true">!</i>}
              {moi && e.cle && <i className="pz-ga-porte" aria-hidden="true" />}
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
        {/* Sans deux-points dans le noir : dans cette colonne étroite, la ligne se coupait devant lui (le rendu du 6 décembre 2026). */}
        <p className="pz-ga-dit">{noir ? 'Ils bougent après toi. Pris, tu perds une étoile.' : 'Ils bougent après toi. Le rouge : là où ils regardent.'}</p>
      </div>
      <p className="sr-only" aria-live="polite">
        {annonce}
      </p>
    </div>
  )
}
