import { useState } from 'react'
import { SIGNES_DU_CODE, reponseDuCode, type CodeVu, type CodeVue, type CoupDeCode } from '../../../../../shared/puits/secrets/code'
import type { PropsDuPlateau } from './plateau'

/** Les signes sont dessinés, pas tapés : un soleil ou une lune de clavier deviennent des emojis sur un téléphone sur deux. */
function Signe({ g, taille }: { g: number; taille: number }) {
  const trace = (() => {
    switch (g) {
      case 0:
        return (
          <>
            <circle cx="12" cy="12" r="5.2" />
            <path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4M4.6 4.6l2.8 2.8M16.6 16.6l2.8 2.8M4.6 19.4l2.8-2.8M16.6 7.4l2.8-2.8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </>
        )
      case 1:
        return <path d="M15.5 2.2a10 10 0 1 0 6.3 13.6a8.2 8.2 0 0 1-6.3-13.6z" />
      case 2:
        return <path d="M12 1.6l3 7 7.6.6-5.8 5 1.8 7.4L12 17.7l-6.6 3.9 1.8-7.4-5.8-5 7.6-.6z" />
      case 3:
        return <path d="M12 1.5l8 10.5-8 10.5L4 12z" />
      case 4:
        return <path d="M12 2.5l10.3 18.5H1.7z" />
      default:
        return <circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" strokeWidth="4.4" />
    }
  })()
  return (
    <span className="pz-co-signe" style={{ color: SIGNES_DU_CODE[g]?.teinte }} aria-hidden="true">
      <svg viewBox="0 0 24 24" width={taille} height={taille} fill="currentColor">{trace}</svg>
    </span>
  )
}

const nomsDe = (code: readonly number[]) => code.map(g => SIGNES_DU_CODE[g]?.nom).join(', ')

/**
 * Le code du Sphinx : on compose une suite de signes (ce qu'on a en main vit ici,
 * en état de composant), on la propose, et le serveur répond par deux nombres.
 * Le code caché n'est jamais ici : on ne dessine que les propositions et leurs
 * réponses. Une case remplie se dit par `aria-pressed` — son nom ne change pas.
 */
export function PlateauDeCode({ f, e, agir, dire, fige }: PropsDuPlateau<CodeVue, CodeVu, CoupDeCode>) {
  const [ligne, setLigne] = useState<(number | null)[]>(() => new Array<number | null>(f.cases).fill(null))
  const pleine = !ligne.includes(null)
  const pion = (classe: string, n: number) => (
    <span>
      <i className={`pz-co-pion pz-co-${classe}`} aria-hidden="true" />
      {n}
    </span>
  )
  const pose = (g: number) => {
    const i = ligne.indexOf(null)
    if (i < 0) return
    setLigne(ligne.map((x, k) => (k === i ? g : x)))
  }
  const propose = () => {
    if (!pleine) return
    const c = ligne as number[]
    // Les mêmes mots que la règle : un refus qu'on voit venir ne part pas au serveur, et ce qu'on tient reste.
    if (e.essais.some(x => x.code.join() === c.join())) return dire('Tu l’as déjà proposé : je te répondrais la même chose.')
    agir({ propose: c })
  }
  const rang = (k: number) => {
    const essai = e.essais[k]
    if (essai) {
      return (
        <li key={k} className="pz-co-rang" aria-label={`Proposition ${k + 1} : ${nomsDe(essai.code)}. ${reponseDuCode(essai.places, essai.ailleurs)}`}>
          <small aria-hidden="true">{k + 1}</small>
          {essai.code.map((g, i) => (
            <Signe key={i} g={g} taille={22} />
          ))}
          <span className="pz-co-reponse" aria-hidden="true">
            {pion('place', essai.places)}
            {pion('ailleurs', essai.ailleurs)}
          </span>
        </li>
      )
    }
    if (k > e.essais.length || fige) {
      return (
        <li key={k} className="pz-co-rang pz-co-a-venir" aria-hidden="true">
          <small>{k + 1}</small>
          {ligne.map((_, i) => (
            <i key={i} />
          ))}
        </li>
      )
    }
    return (
      <li key={k} className="pz-co-rang pz-co-en-cours">
        <small aria-hidden="true">{k + 1}</small>
        {ligne.map((g, i) => (
          <button
            key={i}
            type="button"
            className={g === null ? 'pz-co-case' : 'pz-co-case pz-co-pleine'}
            aria-label={`Case ${i + 1}`}
            aria-describedby={g === null ? undefined : `pz-co-nom-${i}`}
            aria-pressed={g !== null}
            disabled={g === null || fige}
            onClick={() => setLigne(ligne.map((x, j) => (j === i ? null : x)))}
          >
            {g !== null && <Signe g={g} taille={28} />}
            {g !== null && (
              <span id={`pz-co-nom-${i}`} className="pz-co-cache">
                {`${SIGNES_DU_CODE[g]?.nom}, toucher pour la vider`}
              </span>
            )}
          </button>
        ))}
      </li>
    )
  }
  return (
    <div className="pz-co" style={{ ['--pz-co-cases' as string]: f.cases }}>
      <p className="pz-co-legende" aria-hidden="true">
        <span><i className="pz-co-pion pz-co-place" />à sa place</span>
        <span><i className="pz-co-pion pz-co-ailleurs" />dans le code, ailleurs</span>
      </p>
      <ol className="pz-co-rangs">{Array.from({ length: f.coupsMax }, (_, k) => rang(k))}</ol>
      <div className="pz-co-palette">
        {SIGNES_DU_CODE.slice(0, f.glyphes).map((s, g) => (
          <button key={g} type="button" aria-label={`Poser : ${s.nom}`} disabled={fige || pleine || (!f.repete && ligne.includes(g))} onClick={() => pose(g)}>
            <Signe g={g} taille={30} />
          </button>
        ))}
      </div>
      <div className="pz-co-pose">
        <button type="button" className="pz-bouton" disabled={fige || !pleine} onClick={propose}>
          Proposer
        </button>
      </div>
    </div>
  )
}
