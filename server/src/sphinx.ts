import express, { type Express, type Request, type Response } from 'express'
import type { AuthStore } from './auth/store'
import type { ProfileStore } from './auth/profiles'
import type { Maintenance } from './core/maintenance'
import type { Sphinx } from './core/sphinx'
import { wrap } from './core/http'
import { readPlayerToken } from './auth/http'
import { quiEstCe } from './maintenance'
import { PAGES_FERMABLES } from '../../shared/maintenance'

export interface DepsDesRoutesDuSphinx {
  sphinx: Pick<
    Sphinx,
    'lire' | 'geste' | 'lirePhrase' | 'finir' | 'annoncerLaPhrase' | 'inscrire' | 'rattraper' | 'quiADesMots' | 'divinsDeTous' | 'lireLaLegende' | 'annoncerLaDescente'
  >
  profiles: ProfileStore
  auth: AuthStore
  maintenance: Maintenance
}

/**
 * Sa page fermée pour qui demande — en maintenance, ou bientôt disponible et
 * lui pas testeur —, ou null. Lu en mémoire (`quiEstCe`) : la ligne des
 * missions le demande à chaque lecture.
 */
export function sphinxFermePour(deps: Pick<DepsDesRoutesDuSphinx, 'auth' | 'profiles' | 'maintenance'>, req: Request): 'maintenance' | 'bientot' | null {
  if (!deps.maintenance.estFermee('sphinx')) return null
  if (deps.maintenance.laisseEntrer('sphinx', quiEstCe(deps, req))) return null
  return deps.maintenance.etatDe('sphinx') === 'bientot' ? 'bientot' : 'maintenance'
}

/**
 * Le Sphinx de l'accueil (`core/sphinx.ts`), pour les profils : comme les
 * missions, avant la porte des animateurs. Un invité anonyme n'en a pas
 * (invariant 8), et le serveur le lui dit.
 */
export function mountSphinx(app: Express, deps: DepsDesRoutesDuSphinx) {
  const petit = express.json({ limit: '2kb' })

  const profilDe = async (req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store')
    const jeton = readPlayerToken(req.header('cookie'))
    const profil = jeton ? await deps.profiles.bySession(jeton) : null
    if (!profil) res.status(401).json({ error: 'Connecte-toi à ton profil pour rencontrer le Sphinx' })
    return profil
  }

  // La visite du jour — tirée et figée à cette lecture si personne ne l'a
  // encore fait —, la phrase du Divin du moment telle qu'il la voit, et les
  // phrases reconstituées : pour tout profil, habitué ou non, l'album la
  // montre. Sa page fermée pour lui, rien ne se lit ni ne se pose : elle le
  // dit, et c'est tout.
  app.get(
    '/api/joueur/sphinx',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const fermee = sphinxFermePour(deps, req)
      // `?chercher` : la page sait faire chercher une énigme qu'un autre membre a trouvée (le 16 décembre 2026) ; une page
      // d'avant, qui ne le dit pas, reçoit sa réponse comme avant.
      res.json(fermee ? { fermee } : await deps.sphinx.lire(profil.id, req.query.chercher !== undefined))
    }),
  )

  // Un geste sur la visite du jour — l'écouter, la remettre à plus tard,
  // répondre, donner sa langue au chat — et son verdict, avec son accusé
  // (`accuse`). Sa porte se ferme avec sa page (`PORTES_DES_PAGES.sphinx`,
  // 423, devant cette route).
  app.post(
    '/api/joueur/sphinx',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.geste(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // « La phrase est retrouvée : la lire » (`{ divin }`) — la décision du propriétaire du 24 novembre 2026 : une phrase
  // reconstituée par tous ne s'impose plus, chacun la dévoile quand il veut, pour de bon et sur tous ses appareils.
  // Une phrase qui attend encore des mots se refuse (409). Sa porte se ferme avec la page (`PORTES_DES_PAGES.sphinx`).
  app.post(
    '/api/joueur/sphinx/phrase',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.lirePhrase(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // « La finir avec le Sphinx » (`{ divin }`, ou `{ divin: null }` pour revenir au Divin du moment) — le choix du
  // propriétaire du 26 novembre 2026 : une phrase retrouvée par tous, chacun peut la finir lui-même, mot à mot. Une phrase
  // pas encore retrouvée, ou qu'il connaît déjà, se refuse (409). Sa porte se ferme avec la page (`PORTES_DES_PAGES.sphinx`).
  app.post(
    '/api/joueur/sphinx/finir',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.finir(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // Un mot qu'on lui a dit, inscrit sur un trait de sa phrase (`{ divin, place, mot }` ; le premier retour de la
  // production, le 24 novembre 2026 : « Je vois nulle part où rentrer le mot des autres ») : juste et déjà trouvé par
  // quelqu'un, il est à lui ; sinon une erreur de moins pour la journée, et plus d'erreur permise, 429. Sa porte se ferme
  // avec la page (`PORTES_DES_PAGES.sphinx`).
  app.post(
    '/api/joueur/sphinx/inscrire',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.inscrire(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // Le mot d'une manche qu'il a manquée, rattrapé dans l'album (`{ manche, geste, place?, reponse? }` ; le choix du
  // propriétaire du 13 décembre 2026 : résoudre ses trois énigmes soi-même, ou voir le mot tout de suite). Un mot qu'il
  // lit déjà se refuse (409). Sa porte se ferme avec la page (`PORTES_DES_PAGES.sphinx`).
  app.post(
    '/api/joueur/sphinx/rattrapage',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.rattraper(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // « À qui demander » (`?divin=`, la fenêtre de la fiche du Divin dans l'album — la maquette validée le 6 décembre 2026) :
  // tous ceux qui ont des mots de cette phrase, combien, et combien lui en manquent — jamais lesquels. Lue à l'ouverture de
  // la fenêtre, pas avec l'album : elle grossit avec le nombre d'habitués. Sa page fermée pour lui, rien ne se lit : 423,
  // comme ses portes.
  app.get(
    '/api/joueur/sphinx/qui',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const fermee = sphinxFermePour(deps, req)
      if (fermee) {
        const page = PAGES_FERMABLES.sphinx
        res.status(423).json({ error: fermee === 'bientot' ? `${page.bientot} : reviens dans quelques jours` : `${page.titre} : reviens un peu plus tard`, [fermee]: 'sphinx' })
        return
      }
      const issue = await deps.sphinx.quiADesMots(profil.id, req.query.divin)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // Il a touché l'annonce d'une phrase retrouvée (`{ divin }`) — « La voir » ou sa croix : elle ne s'y redira plus, sur
  // aucun de ses appareils ; jusque-là, l'accueil la redit. Rien ne s'y joue : pas de porte. Sa page fermée pour lui, la
  // carte ne paraît pas.
  app.post(
    '/api/joueur/sphinx/annonce',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.annoncerLaPhrase(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // Les Divins descendus sur quelqu'un (le choix du propriétaire du 6 décembre 2026) : leur bijou se montre dans la
  // collection de chacun, avec le premier sur qui il est descendu — lui seul —, et leur légende se lit à la demande. Ni sous la porte du Sphinx ni sous sa
  // page : un Divin descendu se voit dans l'album même là où le Sphinx est fermé. Jamais comment, ni où, ni quand.
  app.get(
    '/api/joueur/divins',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      res.json(await deps.sphinx.divinsDeTous(profil.id))
    }),
  )

  // « Il est descendu : lire sa légende » (`{ divin }`) : à lui pour de bon, sur tous ses appareils — la même ligne que la
  // phrase dévoilée du Sphinx. Un Divin descendu sur personne se refuse (409).
  app.post(
    '/api/joueur/divins/legende',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.lireLaLegende(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )

  // L'accueil a montré la descente d'un Divin (`{ divin }`) : elle ne s'y redira plus, sur aucun de ses appareils.
  app.post(
    '/api/joueur/divins/annonce',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const issue = await deps.sphinx.annoncerLaDescente(profil.id, req.body)
      if ('refus' in issue) res.status(issue.refus).json({ error: issue.error })
      else res.json(issue)
    }),
  )
}
