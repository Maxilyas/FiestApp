import express, { type Express, type Request } from 'express'
import type { AuthStore } from './auth/store'
import type { ProfileStore } from './auth/profiles'
import type { Maintenance } from './core/maintenance'
import type { AnneeStore } from './core/annee'
import { wrap } from './core/http'
import { readPlayerToken } from './auth/http'
import { quiEstCe } from './maintenance'
import type { AnnonceDeLAdministrateur } from '../../shared/profil'

export interface DepsDesRoutesDeLAnnee {
  annee: Pick<AnneeStore, 'anneeDe' | 'anneeDuJour'>
  profiles: ProfileStore
  auth: AuthStore
  maintenance: Maintenance
  maintenant: () => number
}

/** La clé de l'annonce de l'année, celle que `POST /api/joueur/annee/vue` retient : une par année, comme une phrase du Sphinx. */
export const cleDeLAnnonceDeLAnnee = (annee: number) => `annee:${annee}`

/** Sa page fermée pour qui demande — en maintenance, ou bientôt et lui ni testeur ni administrateur —, ou null. Lu en mémoire. */
export function anneeFermeePour(deps: Pick<DepsDesRoutesDeLAnnee, 'auth' | 'profiles' | 'maintenance'>, req: Request): 'maintenance' | 'bientot' | null {
  if (!deps.maintenance.estFermee('annee')) return null
  if (deps.maintenance.laisseEntrer('annee', quiEstCe(deps, req))) return null
  return deps.maintenance.etatDe('annee') === 'bientot' ? 'bientot' : 'maintenance'
}

/**
 * L'annonce de l'année sur l'accueil, ou null : **tant qu'il ne l'a pas
 * ouverte** — sa clé absente de ses phrases annoncées, lues dans le lot de
 * l'accueil, sans un aller-retour de plus — et là seulement où sa page s'ouvre
 * à lui (`ouverte`, la règle de la maintenance : un testeur et l'administrateur
 * la voient en avant-première). Le téléphone ne la retient pas : c'est la page
 * qui, montrée, le dit au serveur (`POST /api/joueur/annee/vue`).
 */
export function annonceDeLAnnee(annee: number, deja: ReadonlySet<string>, ouverte: boolean): Extract<AnnonceDeLAdministrateur, { sorte: 'annee' }> | null {
  const cle = cleDeLAnnonceDeLAnnee(annee)
  if (!ouverte || deja.has(cle)) return null
  return { id: cle, sorte: 'annee', annee }
}

/**
 * L'année d'un joueur (`shared/annee.ts`), pour les profils : avant la porte
 * des animateurs, comme le puits. Un invité anonyme n'a pas d'année
 * (invariant 8), et le serveur le lui dit.
 */
export function mountAnnee(app: Express, deps: DepsDesRoutesDeLAnnee) {
  const petit = express.json({ limit: '1kb', strict: false })

  const profilDe = async (req: Request, res: express.Response) => {
    res.set('Cache-Control', 'no-store')
    const jeton = readPlayerToken(req.header('cookie'))
    const profil = jeton ? await deps.profiles.bySession(jeton) : null
    if (!profil) res.status(401).json({ error: 'Connecte-toi à ton profil pour revoir ton année' })
    return profil
  }

  // Son année : fermée pour lui, elle le dit, et rien d'autre — ni un chiffre, ni sa personnalité.
  app.get(
    '/api/joueur/annee',
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      const fermee = anneeFermeePour(deps, req)
      if (fermee) return void res.json({ fermee })
      res.json(await deps.annee.anneeDe(profil))
    }),
  )

  // La page a montré son premier écran : l'accueil ne l'annonce plus, sur aucun de ses appareils (une ligne `annoncee` de
  // `profile_sphinx`, sous `annee:<année>` — une clé qui n'est celle d'aucun Divin). Sa porte se ferme avec sa page
  // (`PORTES_DES_PAGES.annee`, 423) : fermée pour lui, il n'a rien vu à retenir.
  app.post(
    '/api/joueur/annee/vue',
    petit,
    wrap(async (req, res) => {
      const profil = await profilDe(req, res)
      if (!profil) return
      await deps.profiles.retenirUnePhraseDuSphinx(profil.id, cleDeLAnnonceDeLAnnee(deps.annee.anneeDuJour()), 'annoncee', deps.maintenant())
      res.json({ accuse: true })
    }),
  )
}
