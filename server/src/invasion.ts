// Les routes de l'Invasion (`core/invasion.ts`, `shared/invasion.ts`) : la
// carte et les assauts pour les profils, sous la campagne ; la saison au QG.
// Un assaut est une partie de la campagne : son signalement et sa correction
// passent par les routes de la série, sous son identifiant.

import express, { type Express, type Request, type Response } from 'express'
import type { InvasionStore } from './core/invasion'
import type { ProfileStore } from './auth/profiles'
import { wrap } from './core/http'
import { noterLeGeste } from './core/journalDesGestes'
import { readPlayerToken } from './auth/http'
import { jourEnToutesLettres } from '../../shared/jour'

interface InvasionDeps {
  invasion: InvasionStore
  profiles: ProfileStore
}

/** Hors de ses jours, l'Invasion n'existe pas : ni la prochaine saison, ni celle d'il y a un mois ne se disent. */
const HORS_DE_SES_JOURS = 'L’Invasion n’est pas là en ce moment : reviens à l’accueil'

export function mountInvasion(app: Express, deps: InvasionDeps) {
  const petit = express.json({ limit: '4kb' })

  const profilDe = async (req: Request, res: Response) => {
    res.set('Cache-Control', 'no-store')
    const jeton = readPlayerToken(req.header('cookie'))
    const profil = jeton ? await deps.profiles.bySession(jeton) : null
    if (!profil) res.status(401).json({ error: 'Connecte-toi à ton profil pour repousser l’invasion' })
    return profil
  }

  app.get(
    '/api/campagne/invasion',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (profil) res.json(await deps.invasion.vueDuJoueur(profil.id))
    }),
  )

  // La chronique et les héros de la saison en vue : deux onglets de sa page, lus à leur ouverture — la carte, relue après
  // chaque assaut, ne les porte pas. Hors de ses jours, rien.
  app.get(
    '/api/campagne/invasion/chronique',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const chronique = await deps.invasion.chronique(profil.id)
      if (!chronique) return res.status(404).json({ error: HORS_DE_SES_JOURS })
      res.json(chronique)
    }),
  )

  app.get(
    '/api/campagne/invasion/heros',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const heros = await deps.invasion.heros(profil.id)
      if (!heros) return res.status(404).json({ error: HORS_DE_SES_JOURS })
      res.json(heros)
    }),
  )

  // Le tutoriel de la saison vu (ou passé) : il ne se rouvre plus de lui-même, et l'annonce de l'accueil s'efface.
  app.post(
    '/api/campagne/invasion/tutoriel',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      await deps.invasion.voirLeTutoriel(profil.id)
      res.json({ ok: true })
    }),
  )

  // L'arrivée des Amnésiens commencée sur l'accueil : marquée vue dès son début, elle ne se rejoue plus d'elle-même.
  app.post(
    '/api/campagne/invasion/arrivee',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      await deps.invasion.voirLArrivee(profil.id)
      res.json({ ok: true })
    }),
  )

  // `{ territoire, front, achat? }` : un assaut, ou celui laissé sur ce front ; `achat: true`, un assaut acheté
  // (`PRIX_D_UN_ASSAUT`), ses assauts du jour faits — l'achat et le départ s'écrivent ensemble.
  app.post(
    '/api/campagne/invasion/assaut',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (profil) res.json(await deps.invasion.commencer(profil.id, req.body?.territoire, req.body?.front, req.body?.achat))
    }),
  )

  // `{ territoire }` : la charge du jour, sur le lieu de la bataille, ou celle laissée en route avant minuit. Hors du
  // quota, une par jour ; ses réponses passent par la route d'un assaut.
  app.post(
    '/api/campagne/invasion/charge',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (profil) res.json(await deps.invasion.commencerLaCharge(profil.id, req.body?.territoire))
    }),
  )

  app.post(
    '/api/campagne/invasion/assaut/:id/reponse',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (profil) res.json(await deps.invasion.repondre(profil.id, String(req.params.id), Number(req.body?.index), req.body?.choix))
    }),
  )

  // La bataille de demain : les propositions, sa voix, les thèmes qu'on peut proposer. Hors du vote — la saison close,
  // ou sa dernière nuit —, rien.
  app.get(
    '/api/campagne/invasion/bataille',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const bataille = await deps.invasion.batailleDeDemain(profil.id)
      if (!bataille) return res.status(404).json({ error: 'Pas de bataille à voter en ce moment' })
      res.json(bataille)
    }),
  )

  // `{ sujet }` : sa voix pour la bataille de demain — proposer un thème, ou en rallier un. Le jour visé se lit ici.
  app.post(
    '/api/campagne/invasion/voix',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (profil) res.json(await deps.invasion.voter(profil.id, req.body?.sujet))
    }),
  )

  // L'appel du Général, parti le 13 décembre 2026 : son adresse répond « introuvable », comme celles de l'Expédition
  // (`api.ts`) — sans cela, la porte des animateurs, plus loin, la prenait pour la sienne et répondait « Connexion
  // requise » à un joueur connecté à son profil.
  app.post('/api/campagne/invasion/appel', (_req, res) => res.status(404).json({ error: 'Introuvable' }))

  // ── Le QG ──────────────────────────────────────────────────────────────

  app.get(
    '/api/admin/invasion',
    wrap(async (_req, res) => {
      res.set('Cache-Control', 'no-store')
      res.json(await deps.invasion.pageDuQg())
    }),
  )

  // `{ id?, jour, jours, emprise?, ouverture?, maintenant? }` : programme une saison — sa bataille d'ouverture comprise —,
  // la règle, ou la lance à l'instant.
  app.post(
    '/api/admin/invasion',
    petit,
    wrap(async (req, res) => {
      const deSuite = req.body?.maintenant === true && req.body?.id === undefined
      const s = await deps.invasion.programmer(req.body ?? {})
      const duree = `${s.jours} jour${s.jours > 1 ? 's' : ''}`
      noterLeGeste(res, {
        sorte: 'campagne',
        resume: deSuite ? `Saison de l’Invasion lancée tout de suite : ${duree}` : `Saison de l’Invasion programmée : ${duree} à partir du ${jourEnToutesLettres(s.jour)}`,
        cible: s.id,
      })
      res.json(await deps.invasion.pageDuQg())
    }),
  )

  // Une saison en cours, fermée à l'instant — un essai de préproduction qu'on referme.
  app.post(
    '/api/admin/invasion/:id/arret',
    wrap(async (req, res) => {
      const s = await deps.invasion.arreter(String(req.params.id))
      if (!s) return res.status(404).json({ error: 'Cette saison est introuvable' })
      noterLeGeste(res, { sorte: 'campagne', resume: `Saison de l’Invasion arrêtée : celle du ${jourEnToutesLettres(s.jour)}, après ${s.jours} jour${s.jours > 1 ? 's' : ''}`, cible: s.id })
      res.json(await deps.invasion.pageDuQg())
    }),
  )

  app.delete(
    '/api/admin/invasion/:id',
    wrap(async (req, res) => {
      const s = await deps.invasion.retirer(String(req.params.id))
      if (!s) return res.status(404).json({ error: 'Cette saison est introuvable' })
      noterLeGeste(res, { sorte: 'campagne', resume: `Saison de l’Invasion retirée : celle du ${jourEnToutesLettres(s.jour)}`, cible: s.id })
      res.json(await deps.invasion.pageDuQg())
    }),
  )
}
