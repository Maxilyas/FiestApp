// L'arrivée des Amnésiens se revoit depuis la page de l'Invasion, à côté du tutoriel, qui se rejoue déjà (le
// propriétaire, le 12 décembre 2026 : « Elle se lance au déclenchement de la saison, passable »). Un rond de la tête de
// la carte ; touché, il fait venir l'animation — son code, sa feuille, ses images — et ce qu'il porte, pour le halo de la
// fin. Rejouée ici, ce sont la tête et le tableau de bord de la carte qui s'engouffrent dans l'épingle, et « Défendre la
// Terre » rend la carte. Rien ne se retient : elle se revoit autant qu'on veut.

import { useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../api'
import { lArrivee } from '../arrivee'
import { useALaDemande } from '../aLaDemande'
import { Icon } from './Icon'
import { sonAvatar } from '../../../shared/sonAvatar'
import { sceauVisible } from '../../../shared/profil'
import type { AvatarDeLArrivee } from './ArriveeDesAmnesiens'

export function RevoirLArrivee() {
  const [avatar, setAvatar] = useState<AvatarDeLArrivee | null>(null)
  const code = useALaDemande(lArrivee, !!avatar)
  const revoir = () => {
    // Le profil léger, lu au toucher : la page l'a lu au départ sans le garder, et c'est un aller-retour, pas un écran.
    void lArrivee.charger().catch(() => {})
    api.joueur.moiLeger().then(
      moi => moi.profile && setAvatar({ ...sonAvatar(moi.profile), finition: moi.profile.finition, sceau: sceauVisible(moi.profile) }),
      () => {},
    )
  }
  return (
    <>
      <button type="button" className="inv-hud-rond" aria-label="Revoir l’arrivée des Amnésiens" onClick={revoir}>
        <Icon name="fusee" />
      </button>
      {/* Portée au corps de la page : la tête de la carte ne fait pas un cadre à elle. */}
      {avatar && code && code !== 'perdu' && createPortal(<code.ArriveeDesAmnesiens avatar={avatar} surLaCarte onFini={() => setAvatar(null)} />, document.body)}
    </>
  )
}
