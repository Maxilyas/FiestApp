import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon } from '../../../components/Icon'
import { executer, type CoupDuScarabee, type EtatDuScarabee, type FicheDuScarabee, type Image, type Instruction, type Liste } from '../../../../../shared/puits/moules/scarabee'
import type { PropsDuPlateau } from './plateau'

/** Chaque signe en mots : ce que l'oreille entend, et ce que dit la palette au toucher long. */
const NOMS: Record<Instruction, string> = { a: 'avancer', g: 'tourner à gauche', d: 'tourner à droite', l: 'allumer', f: 'réciter la formule' }
const LISTES: Record<Liste, string> = { tablette: 'La tablette', formule: 'La formule' }
/** Le temps d'une image du lancer : assez pour suivre le scarabée, pas assez pour s'impatienter. */
const IMAGE_MS = 320

// La liste où l'on grave survit à chaque signe : la salle remonte le plateau à chaque coup joué, et il fallait
// reprendre la formule après chaque signe qu'on y gravait. Elle est à son énigme : une autre repart sur la tablette.
let listeTenue: { fiche: string; liste: Liste } | null = null

/** Un signe dessiné : la flèche d'un pas, les deux quarts de tour, la flamme, et le « F » de la formule. */
function Signe({ i }: { i: Instruction }) {
  if (i === 'a') return <Icon name="arrow-up" />
  if (i === 'f') return <b className="pz-sc-f">F</b>
  if (i === 'l') {
    return (
      <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.5c.6 3.2 4.8 5.3 4.8 10.1A4.8 4.8 0 0 1 12 17.4a4.8 4.8 0 0 1-4.8-4.8c0-2.2 1.2-3.5 2.3-4.6.2 1.5.9 2.5 2 2.9-.6-3 .2-6 .5-8.4Z" fill="currentColor" />
        <path d="M6.5 20.5h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  // Un quart de tour : l'arc part vers le haut et se courbe du côté où il tourne.
  const gauche = i === 'g'
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" style={gauche ? { scale: '-1 1' } : undefined}>
      <path d="M7 20V12a5 5 0 0 1 5-5h6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="m14.5 3.5 4 3.5-4 3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Le scarabée vu de dessus, la tête vers le haut : la salle le tourne vers où il regarde. */
function LeScarabee({ cap }: { cap: number }) {
  return (
    <svg className="pz-sc-scarabee" viewBox="0 0 24 24" aria-hidden="true" style={{ rotate: `${cap * 90}deg` }}>
      <g stroke="#3b2a12" strokeWidth="1.1" strokeLinecap="round">
        <path d="M6.5 9.5 3.5 8M6.5 13 3 13M6.8 16.5 4 18.5M17.5 9.5l3-1.5M17.5 13l3.5 0M17.2 16.5l2.8 2" />
      </g>
      <ellipse cx="12" cy="14" rx="5.6" ry="7" fill="#e3b448" stroke="#5a3e12" strokeWidth="1" />
      <path d="M12 7.4v13.4" stroke="#5a3e12" strokeWidth="0.9" />
      <circle cx="12" cy="5.4" r="3" fill="#c9962e" stroke="#5a3e12" strokeWidth="1" />
      <path d="M10.2 3 9 1.2M13.8 3 15 1.2" stroke="#5a3e12" strokeWidth="1" strokeLinecap="round" />
      <ellipse cx="10" cy="11.5" rx="1.4" ry="2.6" fill="#fff4d0" opacity="0.5" />
    </svg>
  )
}

/**
 * Le scarabée mécanique : la salle vue de dessus — ses dalles, le vide autour,
 * ses braseros —, la tablette et la formule qu'on grave, la palette des signes
 * et « Lancer ». Chaque signe gravé ou effacé est un coup ; la liste où l'on
 * grave, elle, se tient ici (on la touche pour la prendre). Le lancer se déroule
 * à l'écran, image par image — la règle est partagée, le téléphone sait le
 * jouer —, puis part à la règle, qui le refuse en mots s'il échoue.
 */
export function PlateauDuScarabee({ f, e, agir, dire, fige }: PropsDuPlateau<FicheDuScarabee, EtatDuScarabee, CoupDuScarabee>) {
  const [liste, setListe] = useState<Liste>(f.formule && listeTenue?.fiche === f.id ? listeTenue.liste : 'tablette')
  // Le lancer à l'écran : ses images, celle qu'on montre, et s'il est parti à la règle — refusé, il reste où il s'est
  // arrêté, jusqu'au signe suivant.
  const [film, setFilm] = useState<{ images: Image[]; k: number; parti: boolean } | null>(null)
  // Le coup part une fois, à la fin du film : lu à chaque rendu, `agir` neuf aurait relancé le minuteur — et le lancer.
  const agirTenu = useRef(agir)
  agirTenu.current = agir
  const prendre = (l: Liste) => {
    listeTenue = { fiche: f.id, liste: l }
    setListe(l)
  }
  // Une image de plus à chaque battement, puis le coup part — gagné ou non, la règle le dira.
  useEffect(() => {
    if (!film || film.parti) return
    const fin = film.k >= film.images.length - 1
    const t = window.setTimeout(() => {
      if (!fin) return setFilm(x => (x ? { ...x, k: x.k + 1 } : x))
      setFilm(x => (x ? { ...x, parti: true } : x))
      agirTenu.current({ lance: true })
    }, IMAGE_MS)
    return () => window.clearTimeout(t)
  }, [film])
  const tourne = film !== null && !film.parti
  const lancer = () => {
    if (!e.tablette.length) return dire('Sa tablette est vide : grave-lui quelque chose.')
    const r = executer(f, e.tablette, e.formule)
    let calme = false
    try {
      calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    } catch {
      calme = false
    }
    // Moins de mouvement : le scarabée se pose où il s'arrête, sans défiler.
    setFilm({ images: r.images, k: calme ? r.images.length - 1 : 0, parti: false })
  }
  // Ce que la salle montre : l'image du lancer, sinon le départ — ou, la partie gagnée, la fin du programme gagnant.
  const fin = e.gagne ? executer(f, e.tablette, e.formule).images : null
  const image: Image = film ? film.images[film.k]! : fin ? fin[fin.length - 1]! : { ici: f.entree, cap: f.cap, allumes: 0, lu: null }
  let rang = 0
  const bits = [...f.sol].map(x => (x === 'b' ? rang++ : -1))
  const braseros = rang
  const allumes = bits.filter(b => b >= 0 && image.allumes & (1 << b)).length
  const tient = fige || tourne
  const signes = (l: Liste, cases: number): ReactNode => (
    <div className={liste === l && f.formule ? 'pz-sc-liste pz-sc-tenue' : 'pz-sc-liste'} role="group" aria-label={f.formule && liste === l ? `${LISTES[l]}, où l’on grave` : LISTES[l]}>
      <ol className="pz-sc-cases">
        {/* La formule dit son nom en tête de sa ligne ; la tablette, qui prend toute la sienne, n'en a pas besoin. On prend
            une liste en touchant l'une de ses cases vides, et la liste prise s'entoure d'or. Un nom sur une ligne à lui
            faisait défiler la salle de 46 px en 360 × 640 (le rendu du 30 novembre 2026). */}
        {l === 'formule' && (
          <li className="pz-sc-nom" aria-hidden="true">
            <b className="pz-sc-f">F</b> =
          </li>
        )}
        {Array.from({ length: cases }, (_, k) => {
          const i = e[l][k]
          const lu = image.lu?.dans === l && image.lu.rang === k
          return (
            <li key={k}>
              {i ? (
                <button type="button" className={lu ? 'pz-sc-case pz-sc-lu' : 'pz-sc-case'} aria-label={`${LISTES[l]}, signe ${k + 1} : ${NOMS[i]}. Touche pour l’effacer.`} disabled={tient} onClick={() => agir({ efface: k, dans: l })}>
                  <Signe i={i} />
                </button>
              ) : (
                <button type="button" className="pz-sc-case pz-sc-vide" aria-label={`${LISTES[l]}, case ${k + 1}, vide${f.formule ? ' : touche pour y graver' : ''}`} disabled={tient} onClick={() => (f.formule ? prendre(l) : dire('Touche un signe en bas : il se grave ici.'))} />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
  return (
    <div className="pz-sc" style={{ '--pz-sc-l': f.large, '--pz-sc-h': f.haut } as CSSProperties}>
      <div className="pz-sc-salle" role="img" aria-label={`La salle : ${braseros} ${braseros > 1 ? 'braseros' : 'brasero'}, ${allumes} ${allumes > 1 ? 'allumés' : 'allumé'}. ${salleEnMots(f)} ${enMots(f, image)}`}>
        {[...f.sol].map((x, c) => {
          if (x === '.') return <i key={c} className="pz-sc-vide-de-salle" />
          const feu = bits[c]! >= 0 && image.allumes & (1 << bits[c]!)
          return (
            <i key={c} className={x === 'b' ? (feu ? 'pz-sc-dalle pz-sc-brasero pz-sc-feu' : 'pz-sc-dalle pz-sc-brasero') : 'pz-sc-dalle'}>
              {c === image.ici && <LeScarabee cap={image.cap} />}
            </i>
          )
        })}
      </div>
      <div className="pz-sc-programme">
        {signes('tablette', f.tablette)}
        {f.formule > 0 && signes('formule', f.formule)}
      </div>
      <div className="pz-sc-pied pz-geste">
        <div className="pz-sc-palette" role="group" aria-label={`Graver dans ${LISTES[liste].toLowerCase()}`}>
          {(f.formule ? (['a', 'g', 'd', 'l', 'f'] as const) : (['a', 'g', 'd', 'l'] as const)).map(i => (
            <button key={i} type="button" className="pz-sc-signe" aria-label={`Graver : ${NOMS[i]}`} disabled={tient} onClick={() => agir({ grave: i, dans: liste })}>
              <Signe i={i} />
            </button>
          ))}
        </div>
        <button type="button" className="pz-bouton" disabled={tient} onClick={lancer}>
          Lancer
        </button>
      </div>
    </div>
  )
}

const caseEnMots = (f: FicheDuScarabee, c: number) => `${'abcdef'[c % f.large] ?? ''}${Math.floor(c / f.large) + 1}`
/** Les dalles où l'on marche, dites à l'oreille : la salle n'est qu'une image pour elle, et le vide autour ne se voit pas. */
function salleEnMots(f: FicheDuScarabee): string {
  const dalles = [...f.sol].flatMap((x, c) => (x === '.' ? [] : [x === 'b' ? `${caseEnMots(f, c)} (brasero)` : caseEnMots(f, c)]))
  return `Les dalles : ${dalles.join(', ')} ; tout le reste est vide.`
}
/** Où il est et où il regarde. */
function enMots(f: FicheDuScarabee, image: Image): string {
  const regards = ['vers le haut', 'vers la droite', 'vers le bas', 'vers la gauche']
  return `Le scarabée est en ${caseEnMots(f, image.ici)}, tourné ${regards[image.cap]}.`
}
