import { useState, type CSSProperties, type ReactNode } from 'react'
import { Icon } from '../../../components/Icon'
import { caseEnMots, entreeEnMots, entreesDe, type CoupDeRayons, type RayonLance, type RayonsVu, type RayonsVue } from '../../../../../shared/puits/secrets/rayons'
import type { PropsDuPlateau } from './plateau'

// Les joyaux posés survivent à chaque rayon : la salle remonte le plateau à chaque coup accepté, et sans cette mémoire
// chaque rayon lancé effacerait le brouillon. Un tour neuf (après une conclusion fausse, la chambre change) repart de rien.
const POSES = new Map<string, number[]>()
const cleDu = (f: RayonsVue, e: RayonsVu) => `${f.id}|${e.tour}`

/** Ce qu'une ouverture sait : le rayon lancé par elle, ou celui qui en est ressorti, et son numéro de paire. */
interface Su { rayon: RayonLance; paire: number | null }

/**
 * Les rayons : la chambre vue de dessus, ses ouvertures tout autour. Toucher une
 * ouverture lance un rayon, que le serveur suit ; ce qu'il a fait se marque sur
 * l'ouverture — bu, renvoyé, ou un numéro, le même à l'entrée et à la sortie.
 * Les joyaux qu'on suppose se posent sur les dalles, en brouillon (ici, jamais
 * au serveur), et « Conclure » les rend tous d'un coup. Le plateau ne connaît
 * pas la cachette : il dessine les rayons qu'on lui a dits.
 */
export function PlateauDeRayons({ f, e, agir, dire, fige }: PropsDuPlateau<RayonsVue, RayonsVu, CoupDeRayons>) {
  const n = f.cote
  const [poses, setPoses] = useState<number[]>(() => POSES.get(cleDu(f, e)) ?? [])
  // Chaque ouverture et ce qu'on en sait ; les rayons ressortis ailleurs sont numérotés dans l'ordre où on les a lancés.
  const su = new Map<number, Su>()
  let paires = 0
  for (const r of e.rayons) {
    const paire = typeof r.issue === 'number' ? ++paires : null
    su.set(r.entree, { rayon: r, paire })
    if (typeof r.issue === 'number') su.set(r.issue, { rayon: r, paire })
  }
  const plus = e.rayons.length >= f.coupsMax
  const poser = (c: number) => {
    const suite = poses.includes(c) ? poses.filter(x => x !== c) : poses.length >= f.joyaux ? null : [...poses, c].sort((a, b) => a - b)
    if (!suite) return dire(`Tu as déjà posé ${f.joyaux} joyaux : retires-en un d’abord.`)
    POSES.set(cleDu(f, e), suite)
    setPoses(suite)
  }
  const conclure = () => {
    if (poses.length !== f.joyaux) return dire(`Pose ${f.joyaux} joyaux sur les dalles, puis conclus.`)
    agir({ conclut: poses })
  }
  const ouverture = (i: number): ReactNode => {
    const s = su.get(i)
    const ou = entreeEnMots(n, i)
    // Bu : un point noir, le rayon s'éteint ; renvoyé : la flèche qui revient. Deux anneaux voisins se confondaient (le rendu du 30 novembre 2026).
    const marque = !s ? null : s.rayon.issue === 'absorbe' ? <i className="pz-ra-bu" /> : s.rayon.issue === 'revenu' ? <Icon name="annuler" /> : String(s.paire)
    const dit = !s ? '' : s.rayon.issue === 'absorbe' ? ' : le rayon a été bu' : s.rayon.issue === 'revenu' ? ' : le rayon est revenu' : s.rayon.entree === i ? ` : ressorti ${entreeEnMots(n, s.rayon.issue as number)}, paire ${s.paire}` : ` : sortie du rayon entré ${entreeEnMots(n, s.rayon.entree)}, paire ${s.paire}`
    return (
      <button
        key={`o${i}`}
        type="button"
        className={s ? 'pz-ra-ouverture pz-ra-su' : 'pz-ra-ouverture'}
        style={placeDe(n, i)}
        aria-label={`Ouverture ${ou}${dit}`}
        disabled={fige || !!s || plus}
        onClick={() => agir({ rayon: i })}
      >
        {marque}
      </button>
    )
  }
  return (
    <div className="pz-ra" style={{ '--pz-ra-n': n } as CSSProperties}>
      <div className="pz-ra-chambre" role="group" aria-label={`La chambre, ${n} dalles sur ${n}, et ses ${entreesDe(n)} ouvertures`}>
        {Array.from({ length: entreesDe(n) }, (_, i) => ouverture(i))}
        {Array.from({ length: n * n }, (_, c) => {
          const pose = poses.includes(c)
          return (
            <button
              key={`c${c}`}
              type="button"
              className={pose ? 'pz-ra-dalle pz-ra-pose' : 'pz-ra-dalle'}
              style={{ gridColumn: (c % n) + 2, gridRow: Math.floor(c / n) + 2 }}
              aria-label={`Dalle ${caseEnMots(n, c)}`}
              aria-pressed={pose}
              disabled={fige}
              onClick={() => poser(c)}
            />
          )
        })}
      </div>
      <p className="pz-ra-legende">
        <span><i className="pz-ra-bu" /> bu</span>
        <span><Icon name="annuler" /> renvoyé</span>
        <span><b>1</b> entrée et sortie</span>
      </p>
      <div className="pz-ra-pied pz-geste">
        <p className="pz-ra-etat" aria-live="polite">
          Joyaux posés : <b>{poses.length} sur {f.joyaux}</b>
        </p>
        <button type="button" className="pz-bouton" disabled={fige || poses.length !== f.joyaux} onClick={conclure}>
          Conclure
        </button>
      </div>
    </div>
  )
}

/** La case d'une ouverture dans la grille de la chambre : la rangée du haut, la colonne de droite, et ainsi de suite. L'exemple la dessine de même (`exemples/Rayons.tsx`). */
export function placeDe(n: number, i: number): CSSProperties {
  const rang = i % n
  const bord = Math.floor(i / n)
  if (bord === 0) return { gridColumn: rang + 2, gridRow: 1 }
  if (bord === 1) return { gridColumn: n + 2, gridRow: rang + 2 }
  if (bord === 2) return { gridColumn: rang + 2, gridRow: n + 2 }
  return { gridColumn: 1, gridRow: rang + 2 }
}
