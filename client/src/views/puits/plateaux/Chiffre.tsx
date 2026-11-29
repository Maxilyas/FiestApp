import { useState } from 'react'
import { ALPHABET, APOSTROPHE, CARRE_DE_POLYBE, decaler, lettresDuMessage, type ChiffreVu, type ChiffreVue, type CoupDeChiffre } from '../../../../../shared/puits/secrets/chiffre'
import type { PropsDuPlateau } from './plateau'

/**
 * Le brouillon d'un message : où en est la molette, si le miroir est retourné,
 * quelle lettre le curseur désigne. Il vit ici, par énigme, et non dans le
 * composant : une réponse fausse remonte le plateau, et le joueur ne doit pas
 * retrouver sa molette à zéro. Rien de tout cela ne part au serveur — seul le
 * mot rendu est un coup.
 */
interface Brouillon { k: number; retourne: boolean; i: number | null }
const BROUILLONS = new Map<string, Brouillon>()
const VIERGE: Brouillon = { k: 0, retourne: false, i: null }

/**
 * Des messages chiffrés, et l'outil de chaque chiffre : une molette (César),
 * un miroir à retourner, une réglette A = 1, un carré de Polybe. Le plateau ne
 * connaît que le message chiffré : il ne juge rien, il envoie le dernier mot.
 * Le nom d'un bouton ne change pas avec son état : le miroir retourné se dit
 * par `aria-pressed`.
 */
export function PlateauDeChiffre({ f, e, agir, dire, fige }: PropsDuPlateau<ChiffreVue, ChiffreVu, CoupDeChiffre>) {
  const [brouillon, setBrouillon] = useState<Brouillon>(() => BROUILLONS.get(f.id) ?? VIERGE)
  const [texte, setTexte] = useState('')
  const change = (b: Brouillon) => { BROUILLONS.set(f.id, b); setBrouillon(b) }
  const { k, retourne, i } = brouillon
  const clos = fige || e.propose !== undefined
  const nombres = f.chiffre === 'nombres' || f.chiffre === 'polybe'
  const lettres = nombres ? lettresDuMessage(f.mots) : []
  const n = lettres.length

  // Ce que l'écran montre du message : à la molette près pour César.
  const mots = f.mots.map(m => (f.chiffre === 'cesar' && typeof m === 'string' ? decaler(m, -k) : m))
  const lu = f.chiffre === 'miroir' ? (retourne ? 'Message remis à l’endroit.' : 'Message en miroir.') : f.chiffre === 'cesar' ? `Message au cran ${k}.` : 'Message en chiffres.'
  const dit = mots.map(m => (typeof m === 'string' ? m : m.join(' '))).join(f.chiffre === 'nombres' || f.chiffre === 'polybe' ? ' / ' : ' ')

  const pas = (sens: 1 | -1) => change({ ...brouillon, i: i === null ? (sens > 0 ? 0 : n - 1) : (i + sens + n) % n })
  const repondre = () => {
    if (clos) return
    if (!texte.trim()) { dire('Écris d’abord le mot.'); return }
    agir({ repond: texte })
  }

  // Le message. Pour A = 1 et Polybe, chaque nombre est une case, et celle que le curseur désigne s'allume.
  let rang = 0
  const message = nombres
    ? mots.map((m, j) => (
      <span key={j} className="pz-ch-nb">
        {typeof m !== 'string' && m.map((x, p) => {
          if (x === APOSTROPHE) return <span key={p} className="pz-ch-ap">{x}</span>
          const allume = rang++ === i
          return <span key={p} className={allume ? 'pz-ch-sym pz-ch-sel' : 'pz-ch-sym'}>{String(x)}</span>
        })}
      </span>
    ))
    : mots.map((m, j) => <span key={j} className="pz-ch-mot">{String(m)}</span>)

  const curseur = (aide: string) => (
    <div className="pz-ch-curseur">
      <button type="button" className="pz-ch-pas" aria-label="Lettre précédente" disabled={clos} onClick={() => pas(-1)}>◂</button>
      <p>{i === null ? aide : <span><b>{i + 1}</b>/{n}</span>}</p>
      <button type="button" className="pz-ch-pas" aria-label="Lettre suivante" disabled={clos} onClick={() => pas(1)}>▸</button>
    </div>
  )

  let outil
  if (f.chiffre === 'cesar') {
    outil = (
      <div className="pz-ch-molette">
        <button type="button" className="pz-ch-cran" aria-label="Reculer la molette d’un cran" disabled={clos} onClick={() => change({ ...brouillon, k: (k + 25) % 26 })}>−</button>
        <p className="pz-ch-valeur"><b>{k}</b><span>{k === 0 ? 'Message tel quel' : `Les lettres reculent de ${k} ${k > 1 ? 'crans' : 'cran'}`}</span></p>
        <button type="button" className="pz-ch-cran" aria-label="Avancer la molette d’un cran" disabled={clos} onClick={() => change({ ...brouillon, k: (k + 1) % 26 })}>+</button>
      </div>
    )
  } else if (f.chiffre === 'miroir') {
    outil = <button type="button" className="pz-ch-retourne" aria-pressed={retourne} disabled={clos} onClick={() => change({ ...brouillon, retourne: !retourne })}>Retourner le message</button>
  } else if (f.chiffre === 'nombres') {
    const choisi = i === null ? null : Number(lettres[i])
    outil = (
      <div className="pz-ch-outil">
        <div className="pz-ch-regle" role="img" aria-label="Réglette : chaque lettre de A à Z avec son rang">
          {[...ALPHABET].map((l, r) => (
            <span key={l} className={choisi === r + 1 ? 'pz-ch-r pz-ch-sel' : 'pz-ch-r'}><b>{l}</b><i>{r + 1}</i></span>
          ))}
        </div>
        {curseur('Touche ▸ : j’allume la lettre dans la réglette.')}
      </div>
    )
  } else {
    const choisi = i === null ? null : String(lettres[i])
    const ligne = choisi === null ? 0 : Number(choisi[0]), colonne = choisi === null ? 0 : Number(choisi[1])
    outil = (
      <div className="pz-ch-polybe">
        <div className="pz-ch-grille" role="img" aria-label="Carré de Polybe : cinq lignes et cinq colonnes, I et J dans la même case">
          <span className="pz-ch-tete" />
          {[1, 2, 3, 4, 5].map(c => <span key={c} className={colonne === c ? 'pz-ch-tete pz-ch-sel-t' : 'pz-ch-tete'}>{c}</span>)}
          {CARRE_DE_POLYBE.flatMap((g, r) => [
            <span key={`t${r}`} className={ligne === r + 1 ? 'pz-ch-tete pz-ch-sel-t' : 'pz-ch-tete'}>{r + 1}</span>,
            ...[...g].map((l, c) => (
              <span key={l} className={ligne === r + 1 && colonne === c + 1 ? 'pz-ch-case pz-ch-sel' : 'pz-ch-case'}>{l === 'I' ? <>I<small>/J</small></> : l}</span>
            )),
          ])}
        </div>
        <p className="pz-ch-aide">Ligne d’abord, colonne ensuite : 34 se lit ligne 3, colonne 4. I et J partagent une case. ▸ allume les lettres une à une.</p>
        {curseur('')}
      </div>
    )
  }

  return (
    <div className="pz-ch">
      <div className="pz-ch-msg" role="img" aria-label={`${lu} ${dit}`}>
        <div className={f.chiffre === 'miroir' && !retourne ? 'pz-ch-txt pz-ch-miroir' : 'pz-ch-txt'}>{message}</div>
      </div>
      {outil}
      <div className="pz-ch-reponse">
        <input
          className="pz-ch-champ"
          type="text"
          value={texte}
          placeholder="Le dernier mot"
          aria-label="Le dernier mot du proverbe"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={24}
          disabled={clos}
          onChange={ev => setTexte(ev.target.value)}
          onKeyDown={ev => { if (ev.key === 'Enter') { ev.preventDefault(); repondre() } }}
        />
        <button type="button" className="pz-bouton" disabled={clos} onClick={repondre}>Répondre</button>
      </div>
    </div>
  )
}
