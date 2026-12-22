import { Fragment } from 'react'
import { EtapeDuChemin } from './LigneDeCollection'
import type { IconName } from './Icon'
import { gemmeDAvatar } from '../gemmes'
import { espacesFines } from '../format'
import { avatarDeLAlbum, voiesDeSaCarte, type LieuDAvatar, type VoieDeSaCarte } from '../../../shared/album'
import { divin } from '../../../shared/divins'

// Comment un avatar se gagne, dit par l'album et par la carte d'un joueur : le
// lieu de chaque étape en icône, et, sur la carte, par où CE joueur l'a eu.
// À part de l'album : la carte s'ouvre en pleine soirée, et n'a que faire de
// ses gemmes, de ses fiches ni du Sphinx.

/** L'icône de chaque lieu où un avatar se gagne : la pastille de sa case dans l'album, et chaque étape de ses voies. */
export const ICONE_DU_LIEU: Record<LieuDAvatar, IconName> = {
  soiree: 'sparkles',
  jour: 'sun',
  campagne: 'target',
  sentiers: 'mountain',
  niveau: 'star',
  saison: 'calendar',
  boutique: 'bag',
  niche: 'paw',
  eclat: 'spark',
  expedition: 'flag',
  // L'arche du gros bouton de l'accueil : le même lieu, la même icône.
  cabinet: 'landmark',
  // La rosette : le flot qu'on remporte avec lui.
  'grand-prix': 'award',
  // Un légendaire offert (`Legendaire.offert`) : il ne se gagne pas, il s'offre.
  cadeau: 'heart',
  // Le point d'interrogation du bouton du puits sur l'accueil : le même lieu, la même icône.
  puits: 'help',
  // Le bouclier de l'Invasion, celui de sa page au QG.
  invasion: 'shield',
}

/**
 * L'avatar qu'il porte sait-il dire comment il est venu ? Pas un emoji de
 * l'inscription, à tout le monde — ni un Divin, qui garde toute sa case :
 * la resserrer pour écrire qu'il n'en dit rien n'apprendrait rien.
 */
export const saitDire = (cle: string | null | undefined): cle is string => !!cle && !divin(cle) && !!avatarDeLAlbum(cle)

/** Une voie, ses étapes l'une sous l'autre : toutes demandées. */
const Voie = ({ voie }: { voie: VoieDeSaCarte }) => (
  <li>
    {voie.etapes.map((e, i) => (
      <Fragment key={i}>
        {i > 0 && <span className="carte-comment-et">et</span>}
        <EtapeDuChemin icone={ICONE_DU_LIEU[e.lieu]} titre={e.titre} regle={e.regle} tenue={e.tenue} progres={null} />
      </Fragment>
    ))}
  </li>
)

/**
 * Comment il l'a eu, sur sa carte (le souhait du propriétaire du 22 décembre
 * 2026 : « cliquer sur les avatars qu'ils ont eus et que ça nous dise comment
 * ils l'ont eu […] plutôt que de devoir retenir la tête de l'avatar et
 * fouiner ») : la voie qu'il tient, cochée, puis — `toutes` — les autres, pour
 * qui le veut aussi. Un légendaire gardé d'une voie disparue (l'Expédition,
 * une règle durcie depuis) le dit plutôt que de se taire. D'un serveur
 * d'avant, qui ne dit pas ses voies, toutes, sans en cocher aucune. Un Divin
 * n'en dit rien (invariant 21).
 */
export function CommentIlLAEu({ cle, nom, tenues, toutes }: { cle: string; nom: string; tenues?: readonly string[]; toutes?: boolean }) {
  if (divin(cle)) return <p className="carte-comment muted small">Comment il descend ne se dit pas.</p>
  const a = avatarDeLAlbum(cle)
  if (!a) return null
  const voies = voiesDeSaCarte(cle, tenues)
  const siennes = voies.filter(v => v.tenue)
  const autres = voies.filter(v => !v.tenue)
  // Un légendaire, et un serveur qui dit ses voies : l'une des siennes, ou aucune de celles qui se montrent.
  const connu = a.sorte !== 'legendaire' || !!tenues
  return (
    <div className="carte-comment" style={gemmeDAvatar(a.rarete)}>
      {connu && <span className="label">{espacesFines(`Comment ${nom} l’a eu`)}</span>}
      {siennes.length > 0 && (
        <ul>
          {siennes.map((v, i) => (
            <Voie key={i} voie={v} />
          ))}
        </ul>
      )}
      {connu && siennes.length === 0 && <p className="small">Par une voie qui n’existe plus.</p>}
      {(toutes || !connu) && autres.length > 0 && (
        <>
          <span className="label">{connu ? 'Il se gagne aussi' : 'Comment il se gagne'}</span>
          <ul>
            {autres.map((v, i) => (
              <Voie key={i} voie={v} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
