import { useState } from 'react'
import { ditDeSorite, phraseDeSorite, termeDeSorite, type CoupDeSorite, type SoriteVu, type SoriteVue } from '../../../../../shared/puits/secrets/sorite'
import type { PropsDuPlateau } from './plateau'

interface Brouillon {
  sujet: string | null
  dit: string | null
  /** Les prémisses déjà employées : un pense-bête, que le Sphinx ne lit pas. */
  barrees: number[]
}

// Ce qu'on a posé survit à une réponse fausse : la salle remonte le plateau à chaque coup accepté, et l'énigme repart.
const NOTES = new Map<string, Brouillon>()

/**
 * Les prémisses, puis qui et ce qu'on en dit : on compose la conclusion et on la
 * rend d'un coup. Les jetons choisis et les prémisses barrées vivent ici ; le
 * serveur ne voit que la conclusion entière.
 */
export function PlateauDeSorite({ f, e, agir, dire, fige }: PropsDuPlateau<SoriteVue, SoriteVu, CoupDeSorite>) {
  const [note, setNote] = useState<Brouillon>(() => {
    const vue = NOTES.get(f.id)
    return vue ? { ...vue, barrees: [...vue.barrees] } : { sujet: null, dit: null, barrees: [] }
  })
  const poser = (suite: Brouillon) => {
    NOTES.set(f.id, suite)
    setNote(suite)
  }
  const clos = fige || e.propose !== null
  const pret = note.sujet !== null && note.dit !== null
  const conclure = () => {
    if (note.sujet === null || note.dit === null) return dire('Choisis qui, puis ce qu’on en dit.')
    agir({ sujet: note.sujet, dit: note.dit })
  }
  return (
    <div className="pz-so">
      <ol className="pz-so-ps">
        {f.premisses.map((p, i) => {
          const barree = note.barrees.includes(i)
          return (
            <li key={i}>
              <button
                type="button"
                className={barree ? 'pz-so-p pz-so-barree' : 'pz-so-p'}
                aria-label={`Prémisse ${i + 1} : ${p.texte}`}
                aria-pressed={barree}
                disabled={clos}
                onClick={() => poser({ ...note, barrees: barree ? note.barrees.filter(k => k !== i) : [...note.barrees, i] })}
              >
                <b aria-hidden="true">{i + 1}</b>
                <span>{p.texte}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="pz-so-rang" role="group" aria-label="De qui parle-t-on ?">
        {f.sujets.map(k => {
          const pris = note.sujet === k
          return (
            <button key={k} type="button" className={pris ? 'pz-so-j pz-so-pris' : 'pz-so-j'} aria-pressed={pris} disabled={clos} onClick={() => poser({ ...note, sujet: k })}>
              {termeDeSorite(f, k)?.sujet}
            </button>
          )
        })}
      </div>
      <div className="pz-so-rang" role="group" aria-label="Qu’en dit-on ?">
        {f.dits.map(l => {
          const pris = note.dit === l
          return (
            <button key={l} type="button" className={pris ? 'pz-so-j pz-so-dit pz-so-pris' : 'pz-so-j pz-so-dit'} aria-pressed={pris} disabled={clos} onClick={() => poser({ ...note, dit: l })}>
              {ditDeSorite(f, l)}
            </button>
          )
        })}
      </div>
      {/* La phrase composée et « Conclure », collées au bas de l'écran tant que le plateau dépasse : elles passaient sous
          le Sphinx en 360 × 640, et on concluait sans voir ce qu'on avait composé. */}
      <div className="pz-geste">
        <p className={pret ? 'pz-so-phrase' : 'pz-so-phrase pz-so-vide'} aria-live="polite">
          {note.sujet !== null && note.dit !== null ? phraseDeSorite(f, note.sujet, note.dit) : note.sujet !== null ? `${termeDeSorite(f, note.sujet)?.sujet} …` : 'Choisis qui, puis ce qu’on en dit.'}
        </p>
        <button type="button" className="pz-bouton" disabled={clos} onClick={conclure}>
          Conclure
        </button>
      </div>
    </div>
  )
}
