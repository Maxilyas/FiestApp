// Les plus profonds du puits du Sphinx : le classement des profils par profondeur.
//
// Tout se lit de mémoire — la profondeur de chacun vient du magasin du puits, les
// profils du magasin des profils. Un seul aller-retour possible : `byIds`, pour un
// profil que ce serveur n'a pas encore chargé ; ses fiches se gardent donc quelques
// minutes, sans quoi chaque ouverture de l'écran relirait la base. Le reste (rang,
// homonymes, masqués) se refait à chaque lecture : c'est du calcul, et un masqué
// ne doit jamais fuir par un classement gardé pour un autre.
//
// Ce fichier reçoit ce dont il a besoin : `PuitsStore` n'importe pas `ProfileStore`.
import type { ProfileRec, ProfileStore } from '../auth/profiles'
import { classer } from '../../../shared/classement'
import { nomsAffiches } from '../../../shared/homonymes'
import { LIGNES_DU_CLASSEMENT_DU_PUITS, type ClassementDuPuits, type LigneDuClassementDuPuits } from '../../../shared/puits/vues'

/** Combien de temps les fiches lues se gardent : un prénom changé ou une suspension se voit au plus tard après. */
export const FICHES_DU_PUITS_GARDEES_MS = 5 * 60_000

export interface DepsDuClassementDuPuits {
  /** La profondeur de chacun, en paliers, de mémoire (`PuitsStore.profondeursDeTous`). */
  profondeurs: () => { profileId: string; profondeur: number }[]
  profils: Pick<ProfileStore, 'byIds' | 'avatarPorte' | 'legendairePorte' | 'apparenceDe' | 'bordureDe' | 'plaqueDe'>
  /** Masqué du classement du quiz du jour : écarté, sauf pour lui-même. */
  masque: (profileId: string) => boolean
  maintenant: () => number
}

export class ClassementDesProfonds {
  // Les fiches lues, `null` pour un profil suspendu ou disparu (`byIds` les tait).
  private fiches = new Map<string, ProfileRec | null>()
  private lueLe = -Infinity

  constructor(private readonly deps: DepsDuClassementDuPuits) {}

  /** Les fiches de ces profils : celles gardées, et un aller-retour pour les seules qui manquent — ou toutes, une fois vieillies. */
  private async fichesDe(ids: string[]): Promise<Map<string, ProfileRec | null>> {
    const maintenant = this.deps.maintenant()
    if (maintenant - this.lueLe > FICHES_DU_PUITS_GARDEES_MS) {
      this.fiches = new Map()
      this.lueLe = maintenant
    }
    const manquants = ids.filter(id => !this.fiches.has(id))
    if (manquants.length > 0) {
      const lus = await this.deps.profils.byIds(manquants)
      manquants.forEach((id, i) => this.fiches.set(id, lus[i] ?? null))
    }
    return this.fiches
  }

  async classement(pour: string): Promise<ClassementDuPuits> {
    const profondeurs = this.deps.profondeurs()
    const fiches = await this.fichesDe(profondeurs.map(p => p.profileId))
    const p = this.deps.profils
    const joueurs: { profil: ProfileRec; profondeur: number }[] = []
    for (const { profileId, profondeur } of profondeurs) {
      const profil = fiches.get(profileId)
      // Un suspendu n'est pas lu ; un masqué ne se montre qu'à lui-même.
      if (!profil || profil.disabledAt || (this.deps.masque(profileId) && profileId !== pour)) continue
      joueurs.push({ profil, profondeur })
    }
    // Faute de date d'arrivée, l'ordre d'arrivée des homonymes est celui des identifiants.
    const arrivee = [...joueurs].sort((a, b) => a.profil.id.localeCompare(b.profil.id))
    const marques = nomsAffiches(arrivee.map(j => ({ id: j.profil.id, name: j.profil.name, avatar: p.avatarPorte(j.profil), legendaire: p.legendairePorte(j.profil) })))
    const nom = (j: (typeof joueurs)[number]) => marques.get(j.profil.id) ?? j.profil.name
    const classes = classer(joueurs, j => j.profondeur, nom, j => j.profil.id)
    const ligne = ({ item: j, rang }: (typeof classes)[number]): LigneDuClassementDuPuits => {
      const { niveau, finition, eclat, legendaire, sceau, laurier } = p.apparenceDe(j.profil)
      const bordure = p.bordureDe(j.profil)
      const plaque = p.plaqueDe(j.profil)
      return {
        profileId: j.profil.id,
        nom: nom(j),
        avatar: p.avatarPorte(j.profil),
        niveau,
        finition,
        ...(legendaire && { legendaire }),
        ...(sceau && { sceau }),
        ...(eclat && { eclat }),
        ...(laurier && { laurier }),
        ...(bordure && { bordure }),
        ...(plaque && { plaque }),
        profondeur: j.profondeur,
        rang,
      }
    }
    const montrees = classes.slice(0, LIGNES_DU_CLASSEMENT_DU_PUITS)
    const sienne = classes.find(c => c.item.profil.id === pour)
    return {
      joueurs: joueurs.length,
      lignes: montrees.map(ligne),
      ...(sienne && !montrees.includes(sienne) && { moi: ligne(sienne) }),
      ...(sienne && { sienne: sienne.item.profil.id }),
    }
  }
}
