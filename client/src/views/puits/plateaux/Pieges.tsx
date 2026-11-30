import { useState, type CSSProperties } from 'react'
import type { CoupDePieges, PiegesVu, PiegesVue } from '../../../../../shared/puits/secrets/pieges'
import type { PropsDuPlateau } from './plateau'

// Les pièges marqués survivent à chaque dalle ouverte : la salle remonte le plateau à chaque coup accepté, et sans cette
// mémoire chaque dalle effacerait les marques. Un tour neuf (un piège pris, la salle réarmée ailleurs) repart de rien.
const MARQUES = new Map<string, number[]>()
// L'outil qu'on tient — ouvrir ou marquer — survit de même : il fallait le reprendre après chaque dalle.
let outilTenu: 'ouvrir' | 'marquer' = 'ouvrir'
const cleDu = (f: PiegesVue, e: PiegesVu) => `${f.id}|${e.tour}`

/** Une dalle dite comme aux échecs : « b3 ». */
const enMots = (f: PiegesVue, c: number) => `${'abcdefgh'[c % f.large] ?? ''}${Math.floor(c / f.large) + 1}`

/**
 * Les pièges du tombeau : une salle de dalles, chacune un coup. Une dalle ouverte
 * dit combien de pièges dorment dans ses huit voisines ; un zéro ouvre les
 * siennes de lui-même. Les pièges qu'on a trouvés se marquent, en brouillon
 * (ici, jamais au serveur) : l'interrupteur dit si un toucher ouvre ou marque,
 * comme aux dessins cachés. Le plateau ne connaît pas les pièges : il dessine
 * les nombres qu'on lui a dits.
 */
export function PlateauDePieges({ f, e, agir, dire, fige }: PropsDuPlateau<PiegesVue, PiegesVu, CoupDePieges>) {
  const [marques, setMarques] = useState<number[]>(() => MARQUES.get(cleDu(f, e)) ?? [])
  const [outil, setOutil] = useState(outilTenu)
  const prendre = (o: 'ouvrir' | 'marquer') => {
    outilTenu = o
    setOutil(o)
  }
  const toucher = (c: number) => {
    const marquee = marques.includes(c)
    if (outil === 'marquer') {
      const suite = marquee ? marques.filter(x => x !== c) : [...marques, c]
      MARQUES.set(cleDu(f, e), suite)
      setMarques(suite)
      return
    }
    if (marquee) return dire('Tu l’as marquée comme piégée : retire la marque d’abord, si tu veux l’ouvrir.')
    agir({ ouvre: c })
  }
  return (
    <div className="pz-pi" style={{ '--pz-pi-l': f.large, '--pz-pi-h': f.haut } as CSSProperties}>
      <div className="pz-pi-salle" role="group" aria-label={`La salle : ${f.large} colonnes, ${f.haut} rangées`}>
        {e.nombres.map((n, c) => {
          const ouverte = n !== null
          const marquee = !ouverte && marques.includes(c)
          const dit = ouverte ? (n ? `ouverte, ${n} ${n > 1 ? 'pièges' : 'piège'} autour` : 'ouverte, rien autour') : marquee ? 'marquée comme piégée' : 'fermée'
          return (
            <button
              key={c}
              type="button"
              className={ouverte ? `pz-pi-dalle pz-pi-ouverte pz-pi-${n}` : marquee ? 'pz-pi-dalle pz-pi-marquee' : 'pz-pi-dalle'}
              aria-label={`${enMots(f, c)}, ${dit}`}
              disabled={fige || ouverte}
              onClick={() => toucher(c)}
            >
              {ouverte && n ? n : null}
            </button>
          )
        })}
      </div>
      {/* L'interrupteur, collé au bas de l'écran quand la salle dépasse : comme aux dessins cachés. Le compte des marques
          y tient, sur « Marquer » : sur une ligne à lui, la salle de huit rangées défilait en 360 × 640. */}
      <div className="pz-pi-outils pz-geste" role="group" aria-label="Un toucher sur une dalle">
        <button type="button" className="pz-pi-outil" aria-pressed={outil === 'ouvrir'} disabled={fige} onClick={() => prendre('ouvrir')}>
          <i className="pz-pi-ouvrir" aria-hidden="true" />
          Ouvrir
        </button>
        <button type="button" className="pz-pi-outil" aria-pressed={outil === 'marquer'} disabled={fige} onClick={() => prendre('marquer')}>
          <i className="pz-pi-piege" aria-hidden="true" />
          Marquer
          <span id="pz-pi-compte" className="pz-pi-compte" aria-live="polite">
            <span className="sr-only">pièges marqués : </span>
            {marques.length} sur {f.pieges}
          </span>
        </button>
      </div>
    </div>
  )
}
