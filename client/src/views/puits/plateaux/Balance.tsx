import { useState } from 'react'
import { lireNombre } from '../../../../../shared/nombres'
import { objetsEnMots, plateauEnMots, type BalanceVu, type BalanceVue, type CoupDeBalance, type ObjetDeLaBalance, type PlateauDeLaBalance } from '../../../../../shared/puits/secrets/balance'
import type { PropsDuPlateau } from './plateau'

// Ce qu'on a tapé survit à une réponse fausse : la salle remonte le plateau à chaque coup accepté.
const BROUILLONS = new Map<string, string>()

/**
 * Chaque objet, en neuf lignes de neuf points comme les dessins des catégories, et sa teinte. La forme seule le
 * distingue : la teinte aide l'œil, elle ne dit rien que la forme ne dise.
 */
const DESSINS: Readonly<Record<ObjetDeLaBalance, { lignes: readonly string[]; teinte: string }>> = {
  scarabee: { teinte: '#e3b448', lignes: ['.#.....#.', '..#...#..', '...###...', '.#######.', '#.##.##.#', '.#######.', '#.##.##.#', '..#####..', '...#.#...'] },
  ankh: { teinte: '#5cc2b6', lignes: ['...###...', '..#...#..', '..#...#..', '...###...', '#########', '....#....', '....#....', '....#....', '....#....'] },
  plume: { teinte: '#f2ead8', lignes: ['....##...', '...####..', '...####..', '..#####..', '..####...', '..####...', '...##....', '...#.....', '..#......'] },
  oeil: { teinte: '#7d9cf0', lignes: ['.........', '..#####..', '.#.....#.', '#..###..#', '#..###..#', '.#.....#.', '..#####..', '...#.....', '..#......'] },
  lotus: { teinte: '#ec93b1', lignes: ['....#....', '...###...', '.#.###.#.', '.##.#.##.', '..#####..', '...###...', '....#....', '....#....', '..#####..'] },
}

function Objet({ o }: { o: ObjetDeLaBalance }) {
  const d = DESSINS[o]
  return (
    <svg className="pz-ba-objet" viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      {d.lignes.flatMap((ligne, y) => [...ligne].map((c, x) => (c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={d.teinte} /> : null)))}
    </svg>
  )
}

/** Un plateau de la balance : ses objets, puis une pierre gravée de ses debens. */
function Plateau({ f, p }: { f: BalanceVue; p: PlateauDeLaBalance }) {
  return (
    <span className="pz-ba-plateau">
      {p.objets.map((r, i) => (
        <Objet key={i} o={f.objets[r]!} />
      ))}
      {p.debens > 0 && <b className="pz-ba-pierre">{p.debens}</b>}
    </span>
  )
}

/**
 * La balance de Maât : les pesées, chacune en équilibre — à gauche, à droite, le
 * fléau entre les deux —, puis la question et le poids qu'on propose, en debens.
 * Le serveur juge ; le plateau ne connaît aucun poids.
 */
export function PlateauDeBalance({ f, e, agir, dire, fige }: PropsDuPlateau<BalanceVue, BalanceVu, CoupDeBalance>) {
  const [texte, setTexteVu] = useState(() => BROUILLONS.get(f.id) ?? '')
  const setTexte = (t: string) => {
    BROUILLONS.set(f.id, t)
    setTexteVu(t)
  }
  const clos = fige || e.propose !== null
  const peser = () => {
    if (clos) return
    // Un nombre tapé se lit avec `lireNombre` : « 12 » comme « 12 » suivi d'une espace.
    const n = lireNombre(texte)
    if (n === null || !Number.isInteger(n) || n < 0) return dire('Écris un poids en debens : un nombre entier.')
    agir({ pese: n })
  }
  return (
    <div className="pz-ba">
      <ol className="pz-ba-pesees">
        {f.pesees.map((p, i) => (
          <li key={i} className="pz-ba-pesee" aria-label={`Balance ${i + 1} : à gauche ${plateauEnMots(f, p.gauche)} ; à droite ${plateauEnMots(f, p.droite)}`}>
            <Plateau f={f} p={p.gauche} />
            <svg className="pz-ba-fleau" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3v17M5 20h14M3 7h18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M5 7 2.5 13h5L5 7Zm14 0-2.5 6h5L19 7Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
            <Plateau f={f} p={p.droite} />
          </li>
        ))}
      </ol>
      <p className="pz-ba-question">
        <span>Combien pèse{f.question.length > 1 ? 'nt' : ''}</span>
        <span className="pz-ba-plateau" aria-label={objetsEnMots(f, f.question)} role="img">
          {f.question.map((r, i) => (
            <Objet key={i} o={f.objets[r]!} />
          ))}
        </span>
        <span>?</span>
      </p>
      {/* La réponse, collée au bas de l'écran tant que les pesées dépassent (`pz-geste`), comme celle d'une devinette. */}
      <div className="pz-geste pz-ba-reponse">
        <input
          className="pz-dv-champ"
          type="text"
          inputMode="numeric"
          value={texte}
          placeholder="Son poids"
          aria-label="Son poids, en debens"
          autoComplete="off"
          enterKeyHint="send"
          maxLength={5}
          disabled={clos}
          onChange={ev => setTexte(ev.target.value)}
          onKeyDown={ev => {
            if (ev.key === 'Enter') {
              ev.preventDefault()
              peser()
            }
          }}
        />
        <span className="pz-ba-unite" aria-hidden="true">debens</span>
        <button type="button" className="pz-bouton" disabled={clos} onClick={peser}>
          Peser
        </button>
      </div>
    </div>
  )
}
