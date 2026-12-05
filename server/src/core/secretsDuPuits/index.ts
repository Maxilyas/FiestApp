// Les énigmes à secret du puits du Sphinx : celles dont la fiche, ou l'état
// qu'elle tire, porte ce qu'il faut trouver — un code caché, le nom du menteur,
// une lettre en clair. Elles vivent ici, au serveur seul : ni `shared/` ni
// `client/` n'importent ce dossier (`puits-secrets.test.ts`), et le téléphone
// n'en reçoit que les deux vues de chaque moule (`vue`, `voir`).
//
// Un moule de plus s'ajoute en une ligne ici, son plateau — qui dessine ces
// vues, jamais la fiche — dans `client/src/views/puits/plateaux/`.
import type { Fiche, SecretQuelconque } from '../../../../shared/puits/socle'
import { balance, BALANCES } from './balance'
import { cadenas, CADENAS } from './cadenas'
import { chiffre, CHIFFRE } from './chiffre'
import { code, CODE } from './code'
import { cryptarithme, CRYPTARITHME } from './cryptarithme'
import { devinette, DEVINETTES } from './devinette'
import { grille, GRILLES } from './grille'
import { menteurs, MENTEURS } from './menteurs'
import { pieges, PIEGES } from './pieges'
import { rayons, RAYONS } from './rayons'
import { sarcophage, SARCOPHAGE } from './sarcophage'
import { sorite, SORITES } from './sorite'

// L'ordre est celui de l'atelier : les sondes, les preuves, les lettres — les devinettes au bout, leurs familles dedans.
// Chacun a ses énigmes écrites : les rayons, les pièges, les cadenas et la balance, que le Sphinx tirait seuls, en
// gardent trois au Livre depuis le 5 décembre 2026.
export const MOULES_A_SECRET: Readonly<Record<string, SecretQuelconque>> = { code, sarcophage, rayons, pieges, menteurs, sorite, grille, cadenas, balance, chiffre, cryptarithme, devinette }
export const FICHES_A_SECRET: readonly Fiche[] = [...CODE, ...SARCOPHAGE, ...RAYONS, ...PIEGES, ...MENTEURS, ...SORITES, ...GRILLES, ...CADENAS, ...BALANCES, ...CHIFFRE, ...CRYPTARITHME, ...DEVINETTES]
// Les noms que des énigmes à secret ont quittés, par leur empreinte : seules des devinettes en ont changé (`renommees`).
export { DEVINETTES_RENOMMEES as NOMS_QUITTES_DES_SECRETS, empreinteDuNom } from './devinette'
