import type { Express } from 'express'
import type { PuitsStore } from './core/puits'
import type { ProfileStore } from './auth/profiles'
import type { Maintenance } from './core/maintenance'
import { wrap } from './core/http'
import { jourDe } from '../../shared/jour'
import { minuitsDeParis } from '../../shared/qg'
import { JOURS_DU_PUITS_AU_QG, lesPlusProfonds, partiesParJour, profondeurDeTous, profondsANommer, type PageDuPuitsAuQg } from '../../shared/qgPuits'

export interface PuitsDuQgDeps {
  puits: Pick<PuitsStore, 'auQg'>
  profiles: Pick<ProfileStore, 'pourLAdministrateurDe'>
  maintenance: Pick<Maintenance, 'etatDe'>
  /** Le puits existe-t-il sur ce serveur (`puitsIci`, calculé une fois au démarrage) ? Ses tables n'existent que là. */
  ici: boolean
  /** L'heure du serveur — celle du quiz du jour, que les tests avancent. */
  maintenant: () => number
}

/**
 * Le puits du Sphinx au QG (`/admin#puits`, le 29 novembre 2026), sous
 * `/api/admin`, gardé d'un bloc (`api.ts`, `admin-seulement.test.ts`).
 *
 * La page se lit sans rien écrire, et ne montre jamais une solution — le
 * propriétaire joue aussi : des comptes, et d'une énigme écrite son titre et
 * son genre (`PuitsStore.auQg`). Là où le puits n'existe pas — en production,
 * tant que `PUITS_EN_PRODUCTION` est faux —, elle le dit et ne lit rien : ses
 * tables n'y sont pas. C'est le serveur qui le sait, jamais le client, à qui
 * la préproduction sert le même code. Des joueurs, rien que le prénom et
 * l'identifiant de qui l'a descellé et des plus profonds, qui ouvrent leur
 * fiche ; d'un lot et d'un aller-retour pour les nommer.
 */
export function mountPuitsDuQg(app: Express, deps: PuitsDuQgDeps) {
  app.get(
    '/api/admin/puits',
    wrap(async (_req, res) => {
      res.json(await pageDuPuitsAuQg(deps))
    }),
  )
}

async function pageDuPuitsAuQg(deps: PuitsDuQgDeps): Promise<PageDuPuitsAuQg> {
  const maintenant = deps.maintenant()
  if (!deps.ici) return { ici: false, maintenant }
  const minuits = minuitsDeParis(maintenant, JOURS_DU_PUITS_AU_QG)
  const lu = await deps.puits.auQg(minuits[0])
  // Les profils à nommer, d'un aller-retour (suspendus compris : ils sont descendus) : qui l'a descellé, et les plus
  // profonds — tous ceux à égalité avec le dixième, que leur nom départage.
  const aNommer = profondsANommer(lu.profondeurs)
  const ids = [...new Set([...aNommer, ...(lu.ouverture ? [lu.ouverture.profil] : [])])]
  const profils = new Map((ids.length ? await deps.profiles.pourLAdministrateurDe(ids) : []).map(p => [p.id, p]))
  const profondeurDe = new Map(lu.profondeurs.map(p => [p.profileId, p.profondeur]))
  const profonds = lesPlusProfonds(
    aNommer.flatMap(id => {
      const p = profils.get(id)
      // Un profil supprimé emporte ses comptes : le voir ici, c'est que la mémoire ne l'a pas encore oublié.
      return p ? [{ id, nom: p.name, login: p.login, suspendu: p.disabledAt !== null, profondeur: profondeurDe.get(id) ?? 0 }] : []
    }),
  )
  return {
    ici: true,
    maintenant,
    aujourdhui: jourDe(maintenant),
    etat: deps.maintenance.etatDe('puits'),
    ouvertPar: lu.ouverture ? { id: lu.ouverture.profil, nom: profils.get(lu.ouverture.profil)?.name ?? null, le: lu.ouverture.le } : null,
    joueurs: lu.joueurs,
    jours: partiesParJour(lu.parHeure, jourDe(maintenant)),
    profondeur: { ...profondeurDeTous(lu.profondeurs.map(p => p.profondeur)), profonds },
    genres: lu.genres,
    ecrites: lu.ecrites,
  }
}
