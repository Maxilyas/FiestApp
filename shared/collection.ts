// Ma collection : tout ce qu'un profil peut gagner, famille par famille — ce
// qu'il a, et sur combien. La tuile du profil et la page de la collection
// lisent le même compte : deux règles auraient fini par dire deux totaux.
//
// Seulement ce qui se gagne. Les vingt-quatre emojis de l'inscription sont à
// tout le monde et ne comptent pas ; les Divins, si : un Divin descendu est à
// lui, et la page ne dit rien de plus que ce qu'il sait déjà — ni jauge ni
// progression vers les autres (invariant 21).

import { compteDeLAlbum } from './album'
import { compteDesTrophees, type ProfilDeLAlbumDesTrophees } from './trophees'
import { themesMontres } from './themes'
import { fondsMontres } from './fonds'
import { gerbesMontrees } from './gerbes'
import { FINITIONS, type PublicProfileDetail } from './profil'
import { LIGUES } from './duels'
import { compteDuCarnet } from './timbres'
import { MOTIFS } from './motifs'

/**
 * Les trois familles, dans l'ordre de la page : deux albums — les avatars,
 * les trophées —, puis le style. Les trophées passaient derrière le style
 * en dix lignes ; un album, comme les avatars, les range à côté d'eux (la
 * maquette 1, le 13 octobre 2026).
 */
export type FamilleDeLaCollection = 'avatars' | 'trophees' | 'style'

/**
 * Une ligne de la collection : les avatars en un album (`shared/album.ts`),
 * les trophées en un autre (`shared/trophees.ts`) et le carnet des fêtes
 * (`shared/timbres.ts`), le style en cinq — les thèmes, puis ce que range
 * `shared/style.ts`, les motifs avec les bordures de ligue.
 */
export type PartieDeLaCollection = 'avatars' | 'trophees' | 'timbres' | 'themes' | 'fonds' | 'gerbes' | 'finitions' | 'bordures'

export interface Compte {
  acquis: number
  total: number
}

export interface LigneDuCompte extends Compte {
  partie: PartieDeLaCollection
}

export interface FamilleDuCompte extends Compte {
  famille: FamilleDeLaCollection
  parties: LigneDuCompte[]
}

/** Ce que le compte lit d'un profil : sa page au complet, ou ce qu'il en faut. */
export type ProfilDeLaCollection = Pick<PublicProfileDetail, 'niveau' | 'legendaires' | 'divins' | 'ouvertes' | 'fonds' | 'puitsMontre' | 'gerbes' | 'motifs' | 'boutique' | 'sentiers' | 'carnet'> &
  ProfilDeLAlbumDesTrophees

const somme = (parties: LigneDuCompte[]): Compte => ({
  acquis: parties.reduce((s, x) => s + x.acquis, 0),
  total: parties.reduce((s, x) => s + x.total, 0),
})

/**
 * Toute sa collection : trois familles, leurs lignes, et le total. Ce qu'un
 * serveur d'avant ne dit pas (ses fonds, ses gerbes, sa boutique) ne se
 * compte pas : le total n'annonce jamais ce que la page ne saurait montrer.
 */
export function compteDeLaCollection(p: ProfilDeLaCollection): { familles: FamilleDuCompte[]; total: Compte } {
  // Un album pour chacun : trois lignes d'avatars rendaient les gens
  // « confus », dix lignes de trophées aussi (le 13 octobre 2026).
  const avatars: LigneDuCompte[] = [{ partie: 'avatars', ...compteDeLAlbum(p) }]
  // Le carnet des fêtes à côté des trophées (le 1er novembre 2026) : un timbre par fête et par an, compté sur les pages
  // de son carnet — l'année en cours entière. Un serveur d'avant ne le dit pas : pas de ligne.
  // Ses flots des Grands Prix y entrent comme des timbres (le 19 novembre 2026) : chacun se compte gagné et à gagner
  // — un Grand Prix couru sans lui ne se rattrape pas, et ceux à venir ne se savent pas : rien qui manque, rien de promis.
  const flots = p.carnet?.flots?.length ?? 0
  const trophees: LigneDuCompte[] = [
    { partie: 'trophees', ...compteDesTrophees(p) },
    ...(p.carnet
      ? [
          (() => {
            const c = compteDuCarnet(p.carnet.timbres, p.carnet.jour)
            return { partie: 'timbres' as const, acquis: c.acquis + flots, total: c.total + flots }
          })(),
        ]
      : []),
  ]
  const style: LigneDuCompte[] = [
    ...(p.boutique ? [{ partie: 'themes' as const, acquis: p.boutique.possedes.length, total: themesMontres(p.boutique.possedes, p.puitsMontre).length }] : []),
    ...(p.fonds ? [{ partie: 'fonds' as const, acquis: p.fonds.length, total: fondsMontres(p.fonds, p.puitsMontre).length }] : []),
    ...(p.gerbes ? [{ partie: 'gerbes' as const, acquis: p.gerbes.length, total: gerbesMontrees(p.gerbes, p.puitsMontre).length }] : []),
    { partie: 'finitions', acquis: p.ouvertes.length, total: FINITIONS.length },
    // Une par ligue atteinte en duel, qu'il porte autour de son avatar : la
    // loge les proposait, la collection ne les rangeait nulle part. Le
    // serveur les tait jusqu'au premier duel classé : zéro, pas absentes.
    // Et leurs motifs dans la même ligne (le 26 novembre 2026), comme la loge
    // les règle dans le même calque : une neuvième ligne passait sous le menu
    // à toutes les tailles de téléphone (12 à 39 px). Un serveur d'avant ne
    // les dit pas : les ligues seules.
    {
      partie: 'bordures',
      acquis: (p.bordures ?? []).length + (p.motifs?.length ?? 0),
      total: LIGUES.length + (p.motifs ? MOTIFS.length : 0),
    },
  ]
  const familles: FamilleDuCompte[] = [
    { famille: 'avatars', ...somme(avatars), parties: avatars },
    { famille: 'trophees', ...somme(trophees), parties: trophees },
    { famille: 'style', ...somme(style), parties: style },
  ]
  return { familles, total: somme(familles.flatMap(f => f.parties)) }
}
