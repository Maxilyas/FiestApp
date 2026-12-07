// La page de l'Invasion (`/invasion`, le 7 décembre 2026) : ses écrans vivent
// dans `Invasion.tsx` ; ici, ce qu'elle lit du profil — comme la campagne, le
// profil léger, préchargé avec sa carte (`donneesDeDepart`) : son thème, sa
// gerbe, la niche de son compagnon, qui réagit à chaque réponse d'un assaut,
// et son niveau, que la fin d'un assaut compare (`useNiveauRelu`).

import { useEffect } from 'react'
import { api } from '../api'
import { porterTheme } from '../themeJoueur'
import { porterGerbe } from '../gerbe'
import { porterNiche } from '../niche'
import { retenirLeNiveau } from '../components/Gains'
import { PageDeLInvasion } from './Invasion'

export function InvasionApp() {
  useEffect(() => {
    let vivant = true
    api.joueur.moiLeger().then(
      moi => {
        if (!vivant) return
        void porterTheme(moi.profile?.theme, moi.profile?.camp)
        porterGerbe(moi.profile?.gerbe)
        porterNiche(moi.profile)
        if (moi.profile) retenirLeNiveau(moi.profile.niveau)
      },
      // Une lecture qui renonce garde le thème retenu ici (`poserThemeRetenu`) : la carte dit seule ce qui ne va pas.
      () => {},
    )
    return () => {
      vivant = false
    }
  }, [])
  return <PageDeLInvasion />
}
