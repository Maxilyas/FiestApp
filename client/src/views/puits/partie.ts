import { hasardDuCoup, pluriel, rejouer, type Fiche, type Geste, type MouleQuelconque, type Rejeu, type Verdict } from '../../../../shared/puits/socle'

// Une partie du puits, côté téléphone, sans React : ce qu'un coup fait à la
// liste des gestes, et ce que l'écran en dit. La règle est celle du serveur
// (`rejouer`, `shared/puits/socle.ts`) : le téléphone montre tout de suite ce
// que le serveur conclura en rejouant les mêmes gestes — il ne décide rien.

/** Ce qu'un coup donne : refusé par la règle, ou la liste d'après et où elle mène. */
export type ApresUnCoup =
  | { refus: string }
  | {
      gestes: Geste[]
      rejeu: Rejeu<unknown>
      /** La partie est gagnée : au serveur de le confirmer, et de dire ses étoiles. */
      gagnee: boolean
      /** Une défaite : sa phrase, et le plateau tel qu'il était au moment du malheur — l'énigme est déjà repartie dessous. */
      perdue?: { phrase: string; etat: unknown }
      /** Ses essais sont épuisés : l'énigme s'ensable, au serveur de le dire. */
      ensablee: boolean
      /** Dans un duel, le plateau entre son coup et celui du Sphinx : l'écran le montre un instant, sans quoi les deux tomberaient ensemble. */
      avantLaRiposte?: { etat: unknown }
    }

export function apresUnCoup(m: MouleQuelconque, f: Fiche, graine: number, gestes: readonly Geste[], coup: unknown): ApresUnCoup {
  const avant = rejouer(m, f, graine, gestes)
  const joue = m.jouer(f, avant.etat, coup)
  if (!joue.etat) return { refus: joue.refus ?? 'Non.' }
  const suite = [...gestes, { coup }]
  const rejeu = rejouer(m, f, graine, suite)
  // La riposte du Sphinx, refaite ici au hasard même du rejeu (`hasardDuCoup`, au rang de ce geste) : le plateau qu'elle
  // laisse est celui d'une défaite à montrer — `rejouer`, lui, a déjà fait repartir l'énigme.
  let riposte: unknown
  if (m.riposte && !m.fini(f, joue.etat)) riposte = m.jouer(f, joue.etat, m.riposte(f, joue.etat, hasardDuCoup(graine, gestes.length))).etat
  const gagnee = !!rejeu.fin && 'gagne' in rejeu.fin
  const perdue = rejeu.fin && 'perdu' in rejeu.fin ? { phrase: rejeu.fin.perdu, etat: riposte ?? joue.etat } : undefined
  return {
    gestes: suite,
    rejeu,
    gagnee,
    ...(perdue && { perdue }),
    ensablee: !!perdue && f.essais != null && rejeu.defaites >= f.essais,
    ...(riposte !== undefined && { avantLaRiposte: { etat: joue.etat } }),
  }
}

/** Ce que l'en-tête compte : la jauge du moule (« 12 min sur 18 »), ses essais, ou ses coups contre le mieux possible. */
export function compteurDe(m: MouleQuelconque, f: Fiche, verdict: Verdict, r: Pick<Rejeu<unknown>, 'etat' | 'coups' | 'defaites'>): { nombre: string; mots: string } {
  const jauge = m.jauge?.(f, r.etat)
  if (jauge) {
    const [nombre = '', ...reste] = jauge.split(' ')
    return { nombre, mots: reste.join(' ') }
  }
  if (f.essais != null) {
    const restants = Math.max(0, f.essais - r.defaites)
    return { nombre: String(restants), mots: restants > 1 ? 'essais' : 'essai' }
  }
  if (m.socle === 'duel') return { nombre: String(r.defaites + 1), mots: r.defaites ? 'parties' : 'partie' }
  // Une énigme sans solution ne dit pas son compte : « sur 1 » trahirait qu'il n'y a rien à poser.
  const mieux = f.impossible ? '' : f.coupsMax ? `sur ${f.coupsMax}` : verdict.coups != null ? (m.socle === 'pose' ? `sur ${verdict.coups}` : `${verdict.coups} au mieux`) : ''
  return { nombre: String(r.coups), mots: [m.unite[r.coups > 1 ? 1 : 0], mieux].filter(Boolean).join(' · ') }
}

/** La phrase d'une énigme résolue : ses coups, et s'il existait plus court. */
export function bilanDe(m: MouleQuelconque, f: Fiche, verdict: Verdict, r: Pick<Rejeu<unknown>, 'coups' | 'defaites'>): string {
  const u = (n: number) => pluriel(n, m.unite[0], m.unite[1])
  if (f.impossible) return 'Bien vu : elle n’a pas de solution.'
  if (m.socle === 'duel') return r.defaites ? `Battu à la ${r.defaites + 1}ᵉ partie.` : 'Battu du premier coup.'
  if (f.essais != null) return r.defaites === 0 ? 'Du premier coup.' : `Au ${r.defaites + 1}ᵉ essai.`
  if (m.socle !== 'chemin' || verdict.coups == null || m.jauge?.(f, m.depart(f, 0))) return `${u(r.coups)}.`
  return r.coups <= verdict.coups ? `${u(r.coups)} : on ne fait pas mieux.` : `${u(r.coups)}. On peut le faire en ${verdict.coups}.`
}

/** Ce que le Sphinx ajoute à une défaite quand la fiche compte ses essais. */
export function resteDit(restants: number): string {
  return restants >= 2 ? `Il te reste *${['', '', 'deux', 'trois', 'quatre', 'cinq'][restants] ?? restants}* essais.` : 'Plus qu’*un* essai.'
}
