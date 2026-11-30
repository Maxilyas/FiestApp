import express, { type Express, type Request, type Response } from 'express'
import type { AuthStore } from './auth/store'
import type { ProfileStore } from './auth/profiles'
import type { Maintenance } from './core/maintenance'
import type { PuitsStore } from './core/puits'
import { wrap } from './core/http'
import { readPlayerToken } from './auth/http'
import { quiEstCe } from './maintenance'
import { MAITRES_POUR_LE_PUITS } from '../../shared/puits/ouverture'
import type { ClassementDuPuits } from '../../shared/puits/vues'

export interface DepsDesRoutesDuPuits {
  puits: Pick<PuitsStore, 'page' | 'commencer' | 'jouer' | 'abandonner' | 'autresCordes' | 'voirLaSolution' | 'noterLOuverture' | 'contester' | 'donnerSonPouce'>
  profiles: ProfileStore
  auth: AuthStore
  maintenance: Maintenance
  /** Le puits existe-t-il sur ce serveur (`puitsIci`) ? Sinon ses routes répondent 404, comme s'il n'y en avait pas. */
  ici: boolean
  /** Les maîtres qu'il tient sur les sentiers : un aller-retour, lu seulement devant un puits scellé. */
  maitresDe: (profileId: string) => Promise<number>
  /** Ouvre la page du puits à tous, comme le ferait le QG. */
  ouvrirATous: () => Promise<void>
  /** Les plus profonds, vus par ce profil (`ClassementDesProfonds.classement`). */
  classement: (profileId: string) => Promise<ClassementDuPuits>
}

/** Sa page fermée pour qui demande — en maintenance, ou scellée et lui pas testeur —, ou null. Lu en mémoire. */
export function puitsFermePour(deps: Pick<DepsDesRoutesDuPuits, 'auth' | 'profiles' | 'maintenance'>, req: Request): 'maintenance' | 'bientot' | null {
  if (!deps.maintenance.estFermee('puits')) return null
  if (deps.maintenance.laisseEntrer('puits', quiEstCe(deps, req))) return null
  return deps.maintenance.etatDe('puits') === 'bientot' ? 'bientot' : 'maintenance'
}

/**
 * Le puits se descelle pour tous quand un joueur tient ses douze maîtres (le
 * choix du propriétaire du 28 novembre 2026). Appelé là où ses maîtres
 * viennent d'être lus de toute façon — son accueil, la fin d'une épreuve de
 * maître — : rien ne se lit pour ça. Un puits déjà ouvert, ou en maintenance,
 * ne bouge pas : seul un puits scellé s'ouvre ainsi. Rend vrai s'il vient de
 * l'ouvrir.
 */
export async function descellerLePuits(deps: Pick<DepsDesRoutesDuPuits, 'puits' | 'maintenance' | 'ici' | 'ouvrirATous'>, profileId: string, maitres: number): Promise<boolean> {
  if (!deps.ici || maitres < MAITRES_POUR_LE_PUITS || deps.maintenance.etatDe('puits') !== 'bientot') return false
  await deps.puits.noterLOuverture(profileId)
  await deps.ouvrirATous()
  return true
}

/**
 * Le puits du Sphinx (`core/puits.ts`), pour les profils : avant la porte des
 * animateurs, comme le Sphinx et le Cabinet. Un invité anonyme n'en a pas
 * (invariant 8), et le serveur le lui dit.
 */
export function mountPuits(app: Express, deps: DepsDesRoutesDuPuits) {
  // `strict: false` : un corps qui n'est pas un objet (`"x"`) arrive au magasin, qui le refuse d'un 404 comme une énigme inconnue.
  const petit = express.json({ limit: '2kb', strict: false })
  // Une énigme tient en quelques centaines de gestes, renvoyés tous ensemble quand le réseau a bégayé.
  const desGestes = express.json({ limit: '64kb' })

  const profilDe = async (req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store')
    if (!deps.ici) {
      res.status(404).json({ error: 'Le puits n’est pas encore creusé' })
      return null
    }
    const jeton = readPlayerToken(req.header('cookie'))
    const profil = jeton ? await deps.profiles.bySession(jeton) : null
    if (!profil) res.status(401).json({ error: 'Connecte-toi à ton profil pour descendre au puits' })
    return profil
  }
  const rendre = (res: Response, issue: object) => {
    if ('refus' in issue && typeof issue.refus === 'number') res.status(issue.refus).json({ error: (issue as { error?: string }).error })
    else res.json(issue)
  }

  // La page : sa profondeur, ses trois cordes, l'atelier, la partie laissée en
  // route. Scellé pour lui, elle le dit, avec les maîtres qu'il tient — et s'il
  // en tient douze, c'est lui qui le descelle, pour tous.
  app.get(
    '/api/puits',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      let fermee = puitsFermePour(deps, req)
      if (fermee === 'bientot') {
        const maitres = await deps.maitresDe(profil.id)
        if (await descellerLePuits(deps, profil.id, maitres)) fermee = null
        else return void res.json({ fermee, maitres, pour: MAITRES_POUR_LE_PUITS })
      }
      if (fermee) return void res.json({ fermee })
      res.json(await deps.puits.page(profil.id, async id => (await deps.profiles.byId(id))?.name ?? null))
    }),
  )

  // Les plus profonds : de mémoire seule, fermés comme la page — un puits scellé ou en maintenance pour lui ne dit rien de
  // ceux qui y sont descendus.
  app.get(
    '/api/puits/classement',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const fermee = puitsFermePour(deps, req)
      if (fermee) return void res.json({ fermee })
      res.json(await deps.classement(profil.id))
    }),
  )

  // Commencer une énigme : une corde du palier (`{ corde }`), celle que le
  // Sphinx invente (`{ invente: true }`), une énigme de l'atelier
  // (`{ enigme }`), une énigme tirée (`{ moule, niveau }`) — ou en rouvrir une
  // laissée en route (`{ partie }`). Sa porte se ferme avec sa page
  // (`PORTES_DES_PAGES.puits`, 423, devant cette route).
  app.post(
    '/api/puits/parties',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      rendre(res, await deps.puits.commencer(profil.id, req.body))
    }),
  )

  // Des gestes de plus (`{ depuis, gestes }`) : le serveur rejoue la partie
  // entière et dit combien il en tient — et sa fin, quand le rejeu y mène.
  app.post(
    '/api/puits/parties/:id/gestes',
    desGestes,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      rendre(res, await deps.puits.jouer(profil.id, String(req.params.id), req.body))
    }),
  )

  // « Je donne ma langue au chat » : l'énigme s'ensable.
  app.post(
    '/api/puits/parties/:id/abandon',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      rendre(res, await deps.puits.abandonner(profil.id, String(req.params.id)))
    }),
  )

  // « D'autres cordes » : les trois se retirent, et celle que le Sphinx invente avec elles.
  app.post(
    '/api/puits/cordes',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      res.json(await deps.puits.autresCordes(profil.id))
    }),
  )

  // « Tu veux voir la plus courte ? » : la solution d'une énigme déjà résolue lui est montrée (`{ enigme }`), et ses gains
  // s'arrêtent à sa note. La page le dit, et sa parole suffit : elle ne peut que lui retirer.
  app.post(
    '/api/puits/solutions',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      res.json(await deps.puits.voirLaSolution(profil.id, req.body))
    }),
  )

  // « Ma réponse était juste ? » (`{ reponse }`) : une réponse que le Sphinx a refusée dans cette partie — lue dans ses
  // gestes, jamais sur la parole du téléphone —, contestée pour que le QG la relise. Sa porte se ferme avec sa page.
  app.post(
    '/api/puits/parties/:id/contestation',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      rendre(res, await deps.puits.contester(profil.id, String(req.params.id), req.body))
    }),
  )

  // Le pouce d'une partie finie (`{ pouce: 'haut' | 'bas' | null }`) : une voix par énigme, qu'il change ou retire.
  app.post(
    '/api/puits/parties/:id/pouce',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      rendre(res, await deps.puits.donnerSonPouce(profil.id, String(req.params.id), req.body))
    }),
  )
}
