import { useRef, type KeyboardEvent } from 'react'
import { Icon, type IconName } from './Icon'

export interface Onglet<T extends string> {
  id: T
  nom: string
  icone?: IconName
  /** Son nom au téléphone, quand la rangée ne tient pas sur une ligne (« Sentiers » pour « Les sentiers ») ; la feuille de la rangée dit quand. */
  court?: string
  /**
   * Ce qui l'attend derrière, compté : un chiffre à l'œil, une phrase au lecteur d'écran. Au-delà de 99, « 99+ » — ce qui attend
   * se compte à peu près ; `entier`, le compte d'un catalogue, qui dit sa taille : le codex montrait « 99+ » sur ses 120 cartes.
   */
  pastille?: { n: number; label: string; entier?: true }
  /**
   * Quelque chose l'attend derrière, qui ne se compte pas : un point d'or à l'œil, sa phrase au lecteur d'écran (« une
   * étape t'attend », sur le volet des parcours d'« Apprendre »). L'accueil en avait un sur l'onglet du défi jusqu'au
   * 9 novembre 2026, parti avec sa tuile.
   */
  point?: string
}

/** Les touches du motif d'onglets, et l'onglet où chacune mène. */
export function ongletVise(touche: string, i: number, n: number): number | null {
  if (touche === 'ArrowRight') return (i + 1) % n
  if (touche === 'ArrowLeft') return (i - 1 + n) % n
  if (touche === 'Home') return 0
  if (touche === 'End') return n - 1
  return null
}

/**
 * Une rangée d'onglets, au doigt comme au clavier. Un seul arrêt de Tab —
 * l'onglet choisi —, les flèches passent au voisin et le choisissent, Début
 * et Fin vont aux extrémités : le lecteur d'écran annonce « onglet, 1 sur
 * 3 », et l'on essaie les flèches. Chaque onglet était un arrêt de Tab, et
 * les flèches ne faisaient rien. `aria-controls` ne vise que le panneau
 * affiché : ceux des autres onglets ne sont pas dans la page.
 */
export function Onglets<T extends string>({
  onglets,
  actif,
  onChoisir,
  label,
  idOnglet,
  idPanneau,
  className = '',
}: {
  onglets: Onglet<T>[]
  actif: T
  onChoisir: (id: T) => void
  label: string
  idOnglet: (id: T) => string
  idPanneau: (id: T) => string
  className?: string
}) {
  const liste = useRef<HTMLDivElement>(null)
  const touche = (e: KeyboardEvent, i: number) => {
    const j = ongletVise(e.key, i, onglets.length)
    if (j === null) return
    e.preventDefault()
    onChoisir(onglets[j].id)
    liste.current?.querySelectorAll<HTMLElement>('[role="tab"]')[j]?.focus()
  }
  return (
    <div ref={liste} className={('onglets ' + className).trim()} role="tablist" aria-label={label}>
      {onglets.map((o, i) => (
        <button
          key={o.id}
          id={idOnglet(o.id)}
          type="button"
          role="tab"
          aria-selected={actif === o.id}
          aria-controls={actif === o.id ? idPanneau(o.id) : undefined}
          tabIndex={actif === o.id ? 0 : -1}
          className={'onglet' + (actif === o.id ? ' actif' : '')}
          onClick={() => onChoisir(o.id)}
          onKeyDown={e => touche(e, i)}
        >
          {o.icone && <Icon name={o.icone} />}
          {o.court ? (
            // L'un ou l'autre se voit — et se lit : celui qu'on cache sort aussi du lecteur d'écran.
            <>
              <span className="onglet-nom">{o.nom}</span>
              <span className="onglet-court">{o.court}</span>
            </>
          ) : (
            o.nom
          )}
          {o.pastille && (
            <>
              <span className="onglet-pastille" aria-hidden="true">
                {o.pastille.n > 99 && !o.pastille.entier ? '99+' : o.pastille.n}
              </span>
              <span className="sr-only">{`, ${o.pastille.label}`}</span>
            </>
          )}
          {o.point && (
            <>
              <span className="onglet-point" aria-hidden="true" />
              <span className="sr-only">{`, ${o.point}`}</span>
            </>
          )}
        </button>
      ))}
    </div>
  )
}
