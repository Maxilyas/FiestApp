import type { CSSProperties, ReactNode } from 'react'
import { Icon } from '../../../components/Icon'
import { bordDe, entreeEnMots, entreesDe } from '../../../../../shared/puits/secrets/rayons'
import { placeDe } from '../plateaux/Rayons'
import { COTE_DE_L_EXEMPLE, SCENES_DE_RAYONS, type SceneDeRayons } from './rayons'

/** Un demi-rayon dans une dalle, de son centre vers un de ses bords. */
type Cote = 'n' | 'e' | 's' | 'o'
const VERS_LE_BORD: Record<'haut' | 'droite' | 'bas' | 'gauche', Cote> = { haut: 'n', droite: 'e', bas: 's', gauche: 'o' }

/** De quel côté d'une dalle se trouve sa voisine. */
function coteVers(n: number, de: number, vers: number): Cote {
  const dx = (vers % n) - (de % n)
  const dy = Math.floor(vers / n) - Math.floor(de / n)
  return dx > 0 ? 'e' : dx < 0 ? 'o' : dy > 0 ? 's' : 'n'
}
const EN_FACE: Record<Cote, Cote> = { n: 's', s: 'n', e: 'o', o: 'e' }

/**
 * Ce qui se dessine du trajet, dalle par dalle : d'où le rayon y arrive, et vers où il en repart — deux demi-rayons,
 * un seul là où il rebrousse chemin. `rang` : l'ordre où ils paraissent, pour que l'œil suive le rayon.
 */
export function brinsDe(n: number, s: SceneDeRayons): Map<number, { cotes: Set<Cote>; rang: number }> {
  const entree = VERS_LE_BORD[bordDe(n, s.entree).bord]
  const brins = new Map<number, { cotes: Set<Cote>; rang: number }>()
  for (const [k, c] of s.trajet.entries()) {
    const avant = s.trajet[k - 1]
    const apres = s.trajet[k + 1]
    const arrive = avant === undefined ? entree : coteVers(n, c, avant)
    // Au bout : il ressort par son ouverture, revient par la sienne, ou continue droit jusqu'au joyau qui le boit.
    const repart = apres !== undefined ? coteVers(n, c, apres) : typeof s.issue === 'number' ? VERS_LE_BORD[bordDe(n, s.issue).bord] : s.issue === 'revenu' ? entree : EN_FACE[arrive]
    const la = brins.get(c) ?? { cotes: new Set<Cote>(), rang: k }
    la.cotes.add(arrive).add(repart)
    brins.set(c, la)
  }
  return brins
}

/** La scène en mots, pour qui ne la voit pas — et sous la chambre, pour tous. */
export function sceneEnMots(n: number, s: SceneDeRayons): string {
  const fin = s.issue === 'absorbe' ? 'un joyau le boit' : s.issue === 'revenu' ? 'il est renvoyé d’où il vient' : `il ressort ${entreeEnMots(n, s.issue)}`
  return `Le rayon entre ${entreeEnMots(n, s.entree)} : ${fin}.`
}

/**
 * L'exemple des rayons (« Montre-moi ») : la chambre du jeu, ses joyaux **visibles**, et le trajet d'un rayon dessiné
 * dalle par dalle — ce que le jeu ne montre jamais. Les ouvertures portent les marques mêmes du plateau (un numéro à
 * l'entrée et à la sortie, le point d'un rayon bu, la flèche d'un rayon renvoyé) : c'est elles qu'on lira en jouant.
 * Rien ne s'y touche : le Sphinx fait avancer les scènes.
 */
export function ExempleDeRayons({ pas }: { pas: number }) {
  const n = COTE_DE_L_EXEMPLE
  const s = SCENES_DE_RAYONS[Math.min(pas, SCENES_DE_RAYONS.length - 1)]!
  const brins = brinsDe(n, s)
  const marque = (i: number): ReactNode => {
    if (i === s.entree) return s.issue === 'absorbe' ? <i className="pz-ra-bu" /> : s.issue === 'revenu' ? <Icon name="annuler" /> : '1'
    return i === s.issue ? '1' : null
  }
  return (
    <div className="pz-ra pz-ex-ra" style={{ '--pz-ra-n': n } as CSSProperties}>
      <div className="pz-ra-chambre" role="img" aria-label={`Une chambre de ${n} dalles sur ${n}, ses ${s.joyaux.length} joyaux visibles. ${sceneEnMots(n, s)}`}>
        {Array.from({ length: entreesDe(n) }, (_, i) => (
          <i key={`o${i}`} className={i === s.entree || i === s.issue ? 'pz-ra-ouverture pz-ra-su' : 'pz-ra-ouverture'} style={placeDe(n, i)}>
            {marque(i)}
          </i>
        ))}
        {Array.from({ length: n * n }, (_, c) => {
          const la = brins.get(c)
          return (
            <i key={`c${c}`} className={s.joyaux.includes(c) ? 'pz-ra-dalle pz-ra-pose' : 'pz-ra-dalle'} style={{ gridColumn: (c % n) + 2, gridRow: Math.floor(c / n) + 2 }}>
              {la && [...la.cotes].map(cote => <b key={cote} className={`pz-ex-brin pz-ex-${cote}`} style={{ '--pz-ex-rang': la.rang } as CSSProperties} />)}
            </i>
          )
        })}
      </div>
      <p className="pz-ex-dit" aria-hidden="true">
        {sceneEnMots(n, s)}
      </p>
      <p className="pz-ra-legende" aria-hidden="true">
        <span><i className="pz-ra-bu" /> bu</span>
        <span><Icon name="annuler" /> renvoyé</span>
        <span><b>1</b> entrée et sortie</span>
      </p>
    </div>
  )
}
