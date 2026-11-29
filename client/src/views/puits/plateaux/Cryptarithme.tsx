import { useId, useState } from 'react'
import { lettresDe, tetes, type CoupDeCryptarithme, type CryptarithmeVu, type CryptarithmeVue } from '../../../../../shared/puits/secrets/cryptarithme'
import type { PropsDuPlateau } from './plateau'

/**
 * Le brouillon d'une addition : les chiffres déjà posés sous les lettres, et la
 * lettre qu'on tient. Il vit ici, par énigme, et non dans le composant : une
 * vérification fausse remonte le plateau, et le joueur ne doit pas retrouver
 * sa grille vide — il corrige ce qu'il avait posé. Rien de tout cela ne part au
 * serveur avant « Vérifier » : seule la proposition entière est un coup.
 */
interface Brouillon { val: Record<string, number>; sel: string | null }
const BROUILLONS = new Map<string, Brouillon>()

/**
 * Des lettres qui valent des chiffres : on touche une lettre, puis un chiffre.
 * Le plateau ne sait pas si l'addition tient — il ne connaît que ce que le
 * joueur a posé, et le serveur juge. Le nom d'un bouton ne change pas avec son
 * état : une lettre ou un chiffre tenus se disent par `aria-pressed`, et la
 * valeur d'une lettre par sa description.
 */
export function PlateauDeCryptarithme({ f, e, agir, dire, fige }: PropsDuPlateau<CryptarithmeVue, CryptarithmeVu, CoupDeCryptarithme>) {
  const uid = useId()
  const [brouillon, setBrouillon] = useState<Brouillon>(() => BROUILLONS.get(f.id) ?? { val: {}, sel: null })
  const change = (b: Brouillon) => { BROUILLONS.set(f.id, b); setBrouillon(b) }
  const { val, sel } = brouillon
  const clos = fige || e.propose !== undefined
  const toutes = lettresDe(f)
  const interdit = tetes(f)
  const complet = toutes.every(l => val[l] !== undefined)
  const n = f.somme.length

  const touche = (lettre: string) => change({ val, sel: sel === lettre ? null : lettre })
  const pose = (d: number) => {
    if (sel === null) { dire('Touche d’abord une lettre.'); return }
    const autre = toutes.find(l => val[l] === d && l !== sel)
    if (autre) { dire(`${autre} porte déjà le ${d}. Libère-la d’abord.`); return }
    if (d === 0 && interdit.has(sel)) { dire('Un nombre ne commence pas par zéro.'); return }
    change({ val: { ...val, [sel]: d }, sel: null })
  }
  const efface = () => {
    if (sel === null) { dire('Touche d’abord la lettre à libérer.'); return }
    if (val[sel] === undefined) { dire(`${sel} n’a pas encore de chiffre.`); return }
    const reste = { ...val }
    delete reste[sel]
    change({ val: reste, sel: null })
  }
  const verifie = () => {
    if (clos) return
    const manque = toutes.filter(l => val[l] === undefined).length
    if (manque) { dire(manque > 1 ? `Il manque ${manque} lettres : donne-leur un chiffre.` : 'Il manque une lettre : donne-lui un chiffre.'); return }
    agir({ valeurs: val })
  }

  const cellule = (lettre: string, cle: string) => (
    <button
      key={cle}
      type="button"
      className={`pz-cy-l${sel === lettre ? ' pz-cy-sel' : ''}${val[lettre] !== undefined ? ' pz-cy-fait' : ''}`}
      aria-label={`Lettre ${lettre}`}
      aria-pressed={sel === lettre}
      aria-describedby={`${uid}-${lettre}`}
      disabled={clos}
      onClick={() => touche(lettre)}
    >
      <b>{lettre}</b>
      <i id={`${uid}-${lettre}`}>{val[lettre] === undefined ? '' : String(val[lettre])}</i>
    </button>
  )
  // Chaque ligne est calée à droite : les colonnes se retrouvent comme sur le papier.
  const ligne = (mot: string, operateur: string, rang: string) => [
    <span key={`${rang}-op`} className="pz-cy-op" aria-hidden="true">{operateur}</span>,
    ...Array.from({ length: n - mot.length }, (_, j) => <span key={`${rang}-v${j}`} aria-hidden="true" />),
    ...[...mot].map((l, j) => cellule(l, `${rang}-${j}`)),
  ]
  const posee = [
    ...f.mots.flatMap((m, i) => ligne(m, i === f.mots.length - 1 ? '+' : '', `t${i}`)),
    <span key="trait" className="pz-cy-trait" aria-hidden="true" />,
    ...ligne(f.somme, '', 's'),
  ]

  const geste = sel === null ? 'Touche une lettre, puis un chiffre.' : val[sel] === undefined ? `Quel chiffre pour ${sel} ?` : `${sel} vaut ${val[sel]} : change-le, ou efface-le.`
  return (
    <div className="pz-cy">
      <div className="pz-cy-add" style={{ gridTemplateColumns: `repeat(${n + 1}, 40px)` }} role="group" aria-label={`L’addition ${f.mots.join(' plus ')} égale ${f.somme}`}>{posee}</div>
      <p className="pz-cy-geste">{geste}</p>
      <div className="pz-cy-chiffres">
        {Array.from({ length: 10 }, (_, d) => {
          const porteur = toutes.find(l => val[l] === d)
          const sien = porteur !== undefined && porteur === sel
          return (
            <button
              key={d}
              type="button"
              className={`pz-cy-d${porteur && !sien ? ' pz-cy-pris' : ''}${sien ? ' pz-cy-sien' : ''}`}
              aria-label={`Chiffre ${d}`}
              aria-pressed={sien}
              disabled={clos}
              onClick={() => pose(d)}
            >
              {d}
              {porteur ? <small aria-hidden="true">{porteur}</small> : null}
            </button>
          )
        })}
      </div>
      <div className="pz-cy-actions">
        <button type="button" className="pz-cy-efface" disabled={clos || sel === null || val[sel] === undefined} onClick={efface}>Effacer</button>
        <button type="button" className="pz-bouton" disabled={clos || !complet} onClick={verifie}>Vérifier</button>
      </div>
    </div>
  )
}
