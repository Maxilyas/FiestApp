import type { Express, Response } from 'express'
import type { PuitsStore, RefusDuPuits } from './core/puits'
import type { ProfileStore } from './auth/profiles'
import type { Maintenance } from './core/maintenance'
import { accountOf } from './auth/http'
import { wrap } from './core/http'
import { noterLeGeste } from './core/journalDesGestes'
import { jourDe } from '../../shared/jour'
import { minuitsDeParis } from '../../shared/qg'
import { JOURS_DU_PUITS_AU_QG, lesPlusProfonds, partiesParJour, profondeurDeTous, profondsANommer, type PageDuPuitsAuQg } from '../../shared/qgPuits'

export interface PuitsDuQgDeps {
  puits: Pick<PuitsStore, 'auQg' | 'reponsesContestees' | 'trancher'>
  profiles: Pick<ProfileStore, 'pourLAdministrateurDe' | 'byId'>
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
 * son genre (`PuitsStore.auQg`). Là où le puits n'existe pas — la production,
 * tant que `PUITS_EN_PRODUCTION` était faux —, elle le dit et ne lit rien : ses
 * tables n'y sont pas. C'est le serveur qui le sait, jamais le client, à qui
 * la préproduction sert le même code. Des joueurs, rien que le prénom et
 * l'identifiant de qui l'a descellé et des plus profonds, qui ouvrent leur
 * fiche ; d'un lot et d'un aller-retour pour les nommer.
 *
 * Les réponses contestées d'une devinette (« Ma réponse était juste ? »), le
 * même jour : la page n'en reçoit que le compte. Les réponses proposées
 * n'arrivent que par leur geste, qui compte d'abord la devinette pour vue sur
 * le profil que tient le compte d'administration — le modèle de « Voir la
 * réponse » du Sphinx —, puis chacune s'accepte ou se refuse. Le journal des
 * gestes les note par le titre de la devinette, jamais par une réponse.
 */
export function mountPuitsDuQg(app: Express, deps: PuitsDuQgDeps) {
  app.get(
    '/api/admin/puits',
    wrap(async (_req, res) => {
      res.json(await pageDuPuitsAuQg(deps))
    }),
  )

  /** Là où le puits n'existe pas, ses gestes non plus : ses tables n'y sont pas. */
  const absent = (res: Response) => {
    if (deps.ici) return false
    res.status(404).json({ error: 'Le puits n’existe pas sur ce serveur.' })
    return true
  }
  const refuse = (res: Response, issue: object): issue is RefusDuPuits => {
    if (!('refus' in issue)) return false
    const r = issue as RefusDuPuits
    res.status(r.refus).json({ error: r.error })
    return true
  }

  // « Voir les réponses proposées » : la devinette comptée pour vue sur son profil, puis ses réponses contestées et de
  // quoi les juger.
  app.post(
    '/api/admin/puits/contestations/:enigme/reponses',
    wrap(async (req, res) => {
      if (absent(res)) return
      const profileId = accountOf(res).profileId
      const issue = await deps.puits.reponsesContestees(String(req.params.enigme), profileId)
      if (refuse(res, issue)) return
      const profil = profileId ? await deps.profiles.byId(profileId) : null
      noterLeGeste(res, {
        sorte: 'profil',
        resume: `Réponses contestées d’une devinette du puits lues au QG : « ${issue.titre} »${issue.deja ? ', déjà connue' : ''} — comptée pour vue sur le profil de ${profil ? `${profil.name} (@${profil.login})` : 'l’administrateur'}`,
        cible: profileId,
      })
      res.json(issue)
    }),
  )

  // « L'accepter », « La refuser » : une réponse proposée, tranchée pour toutes ses contestations. Chaque route écrite en
  // toutes lettres : la référence de l'API les lit dans le code (`documentation.test.ts`).
  const trancher = (issue: 'acceptee' | 'refusee', dit: string) =>
    wrap(async (req, res) => {
      if (absent(res)) return
      const tranchee = await deps.puits.trancher(String(req.params.enigme), req.body, issue)
      if (refuse(res, tranchee)) return
      // Le titre, jamais la réponse : le journal se relit, et le propriétaire joue aussi.
      noterLeGeste(res, {
        sorte: 'puits',
        resume: `Réponse contestée ${dit}, pour la devinette « ${tranchee.titre} » — ${tranchee.contestations} contestation${tranchee.contestations > 1 ? 's' : ''} close${tranchee.contestations > 1 ? 's' : ''}`,
        cible: null,
      })
      res.json({ issue: tranchee.issue, contestations: tranchee.contestations })
    })
  app.post('/api/admin/puits/contestations/:enigme/accepter', trancher('acceptee', 'acceptée — juste pour les parties à venir'))
  app.post('/api/admin/puits/contestations/:enigme/refuser', trancher('refusee', 'refusée'))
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
    contestees: lu.contestees,
  }
}
