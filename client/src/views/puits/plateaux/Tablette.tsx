import { useState } from 'react'
import type { CoupDeTablette, EtatDeTablette, FicheDeTablette } from '../../../../../shared/puits/moules/tablette'
import type { PropsDuPlateau } from './plateau'

// Le signe du carré empoisonné : un dessin, parce qu'une tête de mort tapée devient un emoji en couleurs sur un téléphone sur deux.
const CRANE = ['..#####..', '.#######.', '#########', '#..###..#', '#..###..#', '####.####', '.#######.', '..#.#.#..', '..#####..']
function Crane({ taille }: { taille: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 9 9" shapeRendering="crispEdges" aria-hidden="true">
      {CRANE.flatMap((ligne, y) => [...ligne].map((c, x) => (c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null)))}
    </svg>
  )
}

/**
 * Une tablette : un premier toucher montre ce qui partirait avec le carré, et
 * « Croquer » — ou un second toucher sur le même carré — le croque. Le carré
 * visé vit ici ; la règle ne reçoit que la bouchée entière. Le plateau garde la
 * trace de la dernière bouchée du Sphinx, en pointillés.
 */
export function PlateauDeTablette({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDeTablette, EtatDeTablette, CoupDeTablette>) {
  const [vise, setVise] = useState<[number, number] | null>(null)
  // 44 px au moins : sept colonnes tiennent tout juste dans les 328 px du plateau.
  const cote = Math.min(56, Math.floor((328 - 8 - 2 * (f.colonnes - 1)) / f.colonnes))
  const bloque = fige || !e.aMoi
  const part = (c: number, r: number) => vise !== null && c >= vise[0] && r >= vise[1]
  const emportes = vise === null ? 0 : e.cols.reduce((n, x, i) => n + (i >= vise[0] ? Math.max(0, x - vise[1]) : 0), 0)

  const cases = []
  // La rangée du bas se dessine en dernier : le carré empoisonné est en bas à gauche, comme sur la table.
  for (let r = f.rangs - 1; r >= 0; r--) {
    for (let c = 0; c < f.colonnes; c++) {
      const cle = `${c}-${r}`
      if (r >= e.cols[c]!) {
        cases.push(<i key={cle} className={e.avant && r < e.avant[c]! ? 'pz-tb-vide pz-tb-de-lui' : 'pz-tb-vide'} aria-hidden="true" />)
      } else if (!c && !r) {
        cases.push(
          <button key={cle} type="button" className="pz-tb-carre pz-tb-poison" aria-label="Le carré empoisonné" disabled={bloque} onClick={() => dire('Celui-là est empoisonné : qui n’a plus que lui a perdu.')}>
            <Crane taille={Math.round(cote * 0.5)} />
          </button>,
        )
      } else {
        const choisi = part(c, r)
        cases.push(
          <button
            key={cle}
            type="button"
            className={choisi ? 'pz-tb-carre pz-tb-vise' : 'pz-tb-carre'}
            aria-label={`Carré, ${r + 1}e rangée, ${c + 1}e colonne`}
            aria-pressed={choisi}
            disabled={bloque}
            // Un premier doigt montre ce qui partirait, un second sur le même carré le croque.
            onClick={() => (vise && vise[0] === c && vise[1] === r ? agir({ mange: [c, r] }) : setVise([c, r]))}
          />,
        )
      }
    }
  }

  return (
    <div className="pz-tb">
      <div className="pz-tb-tablette" style={{ ['--cote' as string]: `${cote}px`, gridTemplateColumns: `repeat(${f.colonnes}, ${cote}px)` }} role="group" aria-label={`La tablette : ${f.rangs} rangées de ${f.colonnes} carrés`}>
        {cases}
      </div>
      <p className="pz-tb-legende" aria-hidden="true">
        <span><i className="pz-tb-p pz-tb-p-poison" />empoisonné</span>
        <span><i className="pz-tb-p pz-tb-p-vise" />ta bouchée</span>
        <span><i className="pz-tb-p pz-tb-p-lui" />sa dernière bouchée</span>
      </p>
      <p className="pz-tb-dit" aria-live="polite">
        {vise === null ? 'Touche un carré pour voir ce qui partirait.' : emportes > 1 ? `Ces ${emportes} carrés partiraient.` : 'Ce carré partirait.'}
      </p>
      <button type="button" className="pz-bouton pz-tb-croque" disabled={bloque || vise === null} onClick={() => vise !== null && agir({ mange: vise })}>
        Croquer
      </button>
    </div>
  )
}
