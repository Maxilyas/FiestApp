// Ce qu'on dit d'une partie du puits : ce que son en-tête compte, la phrase
// d'une énigme résolue, ce qu'il reste d'essais pour descendre. Pur, et
// partagé : le téléphone le dit des énigmes qu'il joue lui-même, le serveur de
// celles à secret, dont le téléphone n'a ni la règle ni l'état.
import { mesureDe, pluriel, type Fiche, type MouleQuelconque, type Rejeu, type Verdict } from './socle'
import { GESTES_AVANT_DE_PREVENIR, GESTES_MAX } from './vues'

/** Ce que le Sphinx dit d'un essai arrivé à sa borne (`GESTES_MAX`) : le serveur le refuse par ces mots, le téléphone avant lui. */
export const TROP_DE_COUPS = 'Trop de coups pour un seul essai : reprends du début.'

/**
 * Les gestes que l'essai en cours peut encore recevoir, d'une liste et de son rejeu (`debut`, où l'essai commence) : le
 * serveur garde au plus `GESTES_MAX` gestes d'une liste tassée, son report compris. Le téléphone tient cette borne avant
 * lui : il refuse le geste de trop au lieu de laisser résoudre une énigme que le serveur ne prendrait pas — sauf le coup
 * qui gagne, qu'une énigme résolue ne se refuse jamais pour sa longueur.
 */
export const resteAvantLaBorne = (gestes: readonly unknown[], r: { debut: number }): number => GESTES_MAX - 1 - (gestes.length - r.debut)
/** L'essai est plein : plus un geste n'y entre, « Du début » seul le vide. */
export const essaiPlein = (gestes: readonly unknown[], r: { debut: number }): boolean => resteAvantLaBorne(gestes, r) <= 0
/**
 * Ce que le Sphinx dit en approchant de la borne, une fois par essai — au geste qui laisse tout juste
 * `GESTES_AVANT_DE_PREVENIR` gestes : prévenu à la borne même, le joueur n'avait plus de quoi finir. Deux lignes de sa
 * boîte en 360 de large, pas trois : plus longue, la phrase la faisait grandir de 21 px sous le plateau (le rendu du
 * 5 décembre 2026).
 */
export const ditAvantLaBorne = (gestes: readonly unknown[], r: { debut: number }): string | null =>
  resteAvantLaBorne(gestes, r) === GESTES_AVANT_DE_PREVENIR ? `Encore *${GESTES_AVANT_DE_PREVENIR}* coups, puis il faudra reprendre du début.` : null

/**
 * Ce que l'en-tête compte : la jauge du moule (« 12 min sur 18 »), ses essais, ou ses coups contre le mieux possible.
 * Une énigme à essais en a autant qu'on veut (le 30 novembre 2026) : une corde du puits (`corde`) dit ce qu'il lui reste
 * pour descendre (« 2 essais pour descendre »), puis, comme à l'atelier, l'essai où l'on en est (« 4ᵉ essai »).
 */
export function compteurDe(m: MouleQuelconque, f: Fiche, verdict: Verdict, r: Pick<Rejeu<unknown>, 'etat' | 'coups' | 'defaites'>, corde = false): { nombre: string; mots: string } {
  const jauge = m.jauge?.(f, r.etat)
  if (jauge) {
    const [nombre = '', ...reste] = jauge.split(' ')
    return { nombre, mots: reste.join(' ') }
  }
  if (f.essais != null) {
    const restants = f.essais - r.defaites
    // « 3 essais » seul ne disait pas si on les avait joués ou s'il les restait (la revue du 29 novembre 2026).
    if (corde && restants > 0) return { nombre: String(restants), mots: restants > 1 ? 'essais pour descendre' : 'essai pour descendre' }
    return { nombre: String(r.defaites + 1), mots: r.defaites ? 'ᵉ essai' : 'ᵉʳ essai' }
  }
  if (m.socle === 'duel') return { nombre: String(r.defaites + 1), mots: r.defaites ? 'parties' : 'partie' }
  // Une énigme sans solution ne dit pas son compte : « sur 1 » trahirait qu'il n'y a rien à poser.
  const mieux = f.impossible ? '' : f.coupsMax ? `sur ${f.coupsMax}` : verdict.coups != null ? (m.socle === 'pose' ? `sur ${verdict.coups}` : `${verdict.coups} au mieux`) : ''
  // Le scarabée compte son programme, pas les retouches qui l'ont écrit (`Moule.mesure`).
  const n = mesureDe(m, f, r)
  return { nombre: String(n), mots: [m.unite[n > 1 ? 1 : 0], mieux].filter(Boolean).join(' · ') }
}

/** La phrase d'une énigme résolue : ses coups, et s'il existait plus court. */
export function bilanDe(m: MouleQuelconque, f: Fiche, verdict: Verdict, r: Pick<Rejeu<unknown>, 'coups' | 'defaites'> & Partial<Pick<Rejeu<unknown>, 'indices' | 'etat'>>): string {
  const u = (n: number) => pluriel(n, m.unite[0], m.unite[1])
  if (f.impossible) return 'Bien vu : elle n’a pas de solution.'
  // Un pas soufflé se dit avec l'essai : « Du premier coup. » seul, sous deux étoiles, se lisait comme une erreur de
  // compte (la tablée du puits, le 30 novembre 2026 — une devinette soufflée, puis trouvée). Un duel aussi, depuis que
  // le Sphinx y souffle un coup (le 5 décembre 2026 : « Battu du premier coup. » sous deux étoiles, au rendu).
  const aide = r.indices ? `, avec ${r.indices > 1 ? `${r.indices} indices` : 'un indice'}` : ''
  if (m.socle === 'duel') return r.defaites ? `Battu à la ${r.defaites + 1}ᵉ partie${aide}.` : `Battu du premier coup${aide}.`
  if (f.essais != null) return r.defaites === 0 ? `Du premier coup${aide}.` : `Au ${r.defaites + 1}ᵉ essai${aide}.`
  const n = mesureDe(m, f, r)
  if (m.socle !== 'chemin' || verdict.coups == null || m.jauge?.(f, m.depart(f, 0))) return `${u(n)}.`
  // D'une traite (`Fiche.dUneTraite`) : au plus court mais pris en chemin, la troisième étoile manque — « on ne fait
  // pas mieux » seul, sous deux étoiles, se lirait comme un faux compte.
  if (n <= verdict.coups) return f.dUneTraite && r.defaites > 0 ? `${u(n)} : on ne fait pas mieux — mais tu t’es fait prendre.` : `${u(n)} : on ne fait pas mieux.`
  return `${u(n)}. On peut le faire en ${verdict.coups}.`
}

/**
 * Ce que le Sphinx dit d'un duel perdu, une fois le plateau reparti : à quel coup du joueur la partie a tourné
 * (`tournantDe`, `shared/puits/socle.ts`) — où chercher, jamais quoi jouer. Jusqu'au 5 décembre 2026, une défaite ne
 * disait rien de sa cause : « impossible à gagner », lisaient les joueurs, d'un duel perdu dès leur premier coup.
 * Deux lignes de sa boîte en 360 de large.
 */
export const ditLeTournant = (coup: number): string =>
  coup === 1 ? 'Tout s’est joué à ton *premier* coup.' : `Tout s’est joué à ton *${coup}ᵉ* coup : avant, tu pouvais gagner.`

/**
 * Ce que le Sphinx dit quand la dernière énigme écrite d'un genre vient d'être résolue (`FinDUnePartie.genreFini`) : le
 * verrou de ses inventions s'ouvre à l'atelier, et sans cette phrase il s'ouvrait en silence. Dite en revenant au puits :
 * deux lignes de sa boîte au plus sous le nom de genre le plus long (`REPLIQUE_D_UNE_STRATE_MAX`,
 * `puits-ecran.test.ts`) — sur trois, la margelle défilerait.
 */
export const ditLeGenreFini = (nom: string): string => `*${nom}* : je t’en invente, désormais.`

/**
 * Ce que le Sphinx dit quand on touche un genre encore fermé de « Mes inventions » : son toucher mène à ses énigmes du
 * Livre, et sans un mot quatre joueurs sur cinq ne savaient pas « si c'est verrouillé ou cassé », ni où ils étaient
 * arrivés (la tablée du 5 décembre 2026, `retours/2026-12-05/tablee-du-puits/synthese.md`). Deux lignes de sa boîte au
 * plus, comme `ditLeGenreFini`.
 */
export const ditLeGenreFerme = (nom: string): string => `*${nom}* : finis d’abord mon Livre.`

/**
 * Ce que le Sphinx ajoute à la première prise d'une énigme à réussir d'une traite (`Fiche.dUneTraite`, les gardiens
 * dans le noir) : la troisième étoile vient de partir, et c'est à ce moment-là qu'il faut le savoir. Avec la phrase de
 * la prise, deux lignes de sa boîte au plus (`puits-ecran.test.ts`).
 */
export const UNE_ETOILE_DE_MOINS = 'Une étoile de moins.'

/**
 * Ce que le Sphinx ajoute à une défaite d'une corde quand la fiche compte ses essais : ce qu'il reste pour descendre,
 * et, les essais passés, qu'on peut continuer — jamais qu'elle s'ensable : seule la langue au chat montre la réponse.
 */
export function resteDit(restants: number): string {
  if (restants >= 2) return `Encore *${['', '', 'deux', 'trois', 'quatre', 'cinq'][restants] ?? restants}* essais pour descendre.`
  if (restants === 1) return 'Plus qu’*un* essai pour descendre.'
  return 'Tu ne descendras plus avec celle-ci, mais cherche autant que tu veux.'
}
