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

  // `{ territoire, front }` : un assaut, ou celui laissé sur ce front.
  app.post(
    '/api/campagne/invasion/assaut',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (profil) res.json(await deps.invasion.commencer(profil.id, req.body?.territoire, req.body?.front))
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

  // `{ territoires }` : les appels d'un Général pour demain.
  app.post(
    '/api/campagne/invasion/appel',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (profil) res.json(await deps.invasion.appeler(profil.id, req.body?.territoires))
    }),
  )

  // ── Le QG ──────────────────────────────────────────────────────────────

  app.get(
    '/api/admin/invasion',
    wrap(async (_req, res) => {
      res.set('Cache-Control', 'no-store')
      res.json(await deps.invasion.pageDuQg())
    }),
  )

  // `{ id?, jour, jours, emprise? }` : programme une saison, ou la règle.
  app.post(
    '/api/admin/invasion',
    petit,
    wrap(async (req, res) => {
      const s = await deps.invasion.programmer(req.body ?? {})
      noterLeGeste(res, { sorte: 'campagne', resume: `Saison de l’Invasion programmée : ${s.jours} jours à partir du ${jourEnToutesLettres(s.jour)}`, cible: s.id })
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
