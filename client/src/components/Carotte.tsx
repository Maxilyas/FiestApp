import type { CSSProperties } from 'react'
import { carotteDe, strateDe } from '../../../shared/puits/strates'

/**
 * La carotte de forage (les strates du puits, le choix du propriétaire du
 * 29 novembre 2026 au soir) : les strates qu'il a traversées, chacune une
 * couche de sa couleur, la sienne en bas, qui se remplit à mesure qu'il y
 * descend. Sur la margelle, à côté de son palier, et au cadran « Le puits » de
 * sa carte, que les autres voient. Ses styles vivent dans `styles.css` : la
 * carte d'un joueur la montre hors du puits, dont la feuille n'est pas chargée.
 *
 * Aucune couleur n'y porte seule une information : le nom de la strate est
 * écrit à côté sur la margelle (la carotte s'y tait, `decorative`), et dit au
 * lecteur d'écran sur la carte.
 */
export function Carotte({ profondeur, couches = 6, decorative = false }: { profondeur: number; couches?: number; decorative?: boolean }) {
  const ici = strateDe(profondeur)
  return (
    <span className="carotte" {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': `Strate : ${ici.nom}` })}>
      {carotteDe(profondeur, couches).map(({ strate, part }) => (
        // La sienne se voit dès qu'il y entre : vide, elle se confondait avec le fond, et la strate qu'on vient de
        // franchir ne se montrait pas sur l'écran de fin.
        <span key={strate.rang} className="carotte-couche" style={{ '--teinte': strate.teinte, '--part': Math.max(part, 0.15).toFixed(3) } as CSSProperties} />
      ))}
    </span>
  )
}

/** « le Calcaire », « l’Argile », « la 8ᵉ strate » : le nom d'une strate dans une phrase. */
export const dansLaPhrase = (nom: string) => nom.charAt(0).toLowerCase() + nom.slice(1)
