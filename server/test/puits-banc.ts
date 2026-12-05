// Ce que plusieurs épreuves du puits partagent sur un serveur jetable (`banc.ts`) — pas une épreuve : rien ne s'y lance.

import Database from 'better-sqlite3'
import type { Banc } from './banc'
import { FICHES_OUVERTES } from '../../shared/puits/catalogue'
import { FICHES_A_SECRET } from '../src/core/secretsDuPuits'
import type { EnigmeFaite } from '../../shared/puits/gains'

/**
 * Le Livre de ces genres, tenu pour fini par ce profil : chacune de leurs énigmes écrites **apprise** (`gel` à 0),
 * ajoutée à son résumé. De quoi ouvrir leurs inventions à l'atelier, que le verrou du 5 décembre 2026 ferme tant que le
 * genre n'est pas fini (`genreFini`) — une épreuve qui veut une énigme inventée n'a pas à jouer d'abord tout un genre.
 *
 * Apprise plutôt que trouvée : elle finit le genre sans palier à rendre — le rattrapage de l'atelier ne compte que les
 * trouvées (`crediterLAtelier`), et la profondeur d'une épreuve ne bouge pas sous elle. Elle vaut pourtant l'expérience
 * d'une étoile dans la ligne du puits : une épreuve qui compte au point près lit ce qu'une fin rapporte
 * (`FinDUnePartie.gains`), ou son total avant et après.
 */
export function tenirLeLivrePourFini(banc: Banc, login: string, ...moules: string[]): void {
  const apprises: Record<string, EnigmeFaite> = Object.fromEntries(
    [...FICHES_OUVERTES, ...FICHES_A_SECRET].filter(f => moules.includes(f.moule)).map(f => [f.id, { e: 'or', etoiles: 1, gel: 0 }]),
  )
  const db = new Database(banc.quizDbUrl.replace(/^file:/, ''))
  try {
    const { id } = db.prepare('SELECT id FROM profiles WHERE login = ?').get(login) as { id: string }
    const ligne = db.prepare('SELECT faites FROM puits_profils WHERE profile_id = ?').get(id) as { faites: string } | undefined
    // Ce qu'il a déjà résolu garde sa note ; une ensablée devient apprise, comme rejouée après sa solution vue.
    const siennes = ligne ? (JSON.parse(ligne.faites) as Record<string, EnigmeFaite>) : {}
    const faites = { ...siennes, ...Object.fromEntries(Object.entries(apprises).filter(([enigme]) => siennes[enigme]?.e !== 'or')) }
    db.prepare(`INSERT INTO puits_profils (profile_id, profondeur, tirages, faites) VALUES (?, 0, 0, ?) ON CONFLICT(profile_id) DO UPDATE SET faites = excluded.faites`).run(id, JSON.stringify(faites))
  } finally {
    db.close()
  }
}
