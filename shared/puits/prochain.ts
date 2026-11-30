// La prochaine récompense de la profondeur (le 30 novembre 2026 : « tu peux faire 1 et 2 », le propriétaire, sur
// « on ne voit pas venir les récompenses ») — la margelle l'annonce dans la ligne de sa profondeur, et le Sphinx en dit
// le détail. Une dérivation des règles qui ouvrent chaque chose à la profondeur, jamais une liste recopiée : les fonds
// (`PALIERS_DES_FONDS_DU_PUITS`), les thèmes (`PALIERS_DES_THEMES_DU_PUITS`), Dédale et Le Minotaure, Le Spéléologue et
// la gerbe de son or, Une strate de plus à chaque strate passé le Magma. Rien d'un Divin (invariant 21), ni la prime de
// confettis des dix paliers, qui reviendrait toujours.
//
// Côté serveur seulement : elle lit les catalogues entiers, et la page du puits n'en reçoit que le résultat
// (`PageDuPuits.prochain`) ; le type et les phrases vivent dans `vues.ts`, que le téléphone charge.

import { FONDS } from '../fonds'
import { GERBES } from '../gerbes'
import { HAUTS_FAITS_DE_CARRIERE, hautFait } from '../hautsfaits'
import { legendaire } from '../legendaires'
import { PALIERS_DES_THEMES_DU_PUITS, theme } from '../themes'
import { EXPLOIT_DES_STRATES, PALIER_DE_DEDALE, PALIER_DU_MINOTAURE, PREMIERE_STRATE_QUI_SE_COMPTE } from './gains'
import { strateDe, strateDeRang } from './strates'
import type { CadeauDuPalier, ProchainPalier } from './vues'

const SPELEOLOGUE = 'hf:speleologue'

/** Ce que la profondeur ouvre une fois, palier par palier, dans l'ordre où la margelle le dit : fond, thème, légendaire, gerbe, trophée. */
function cadeauxUneFois(): Map<number, CadeauDuPalier[]> {
  const parPalier = new Map<number, CadeauDuPalier[]>()
  const ajouter = (palier: number, c: CadeauDuPalier) => parPalier.set(palier, [...(parPalier.get(palier) ?? []), c])
  for (const f of FONDS) if (f.puits && 'palier' in f.puits) ajouter(f.puits.palier, { sorte: 'fond', nom: f.nom })
  for (const [cle, palier] of Object.entries(PALIERS_DES_THEMES_DU_PUITS)) {
    const t = theme(cle)
    if (t) ajouter(palier, { sorte: 'theme', nom: t.nom })
  }
  for (const [cle, palier] of [['lg:dedale', PALIER_DE_DEDALE], ['lg:minotaure', PALIER_DU_MINOTAURE]] as const) {
    const l = legendaire(cle)
    if (l) ajouter(palier, { sorte: 'legendaire', nom: l.nom })
  }
  const speleo = HAUTS_FAITS_DE_CARRIERE.find(h => h.key === SPELEOLOGUE)
  if (speleo) {
    for (const g of GERBES) if ('palier' in g.par && g.par.palier === SPELEOLOGUE) ajouter(speleo.paliers[g.par.au - 1]!, { sorte: 'gerbe', nom: g.nom })
    speleo.paliers.forEach((palier, i) => ajouter(palier, { sorte: 'trophee', nom: speleo.title, metal: (i + 1) as 1 | 2 | 3 }))
  }
  return parPalier
}

const UNE_FOIS = cadeauxUneFois()
const PALIERS_UNE_FOIS = [...UNE_FOIS.keys()].sort((a, b) => a - b)
const STRATE_DE_PLUS = hautFait(EXPLOIT_DES_STRATES)?.title ?? 'Une strate de plus'

/**
 * Le prochain palier qui ouvre quelque chose, plus bas que sa profondeur, et tout ce qu'il ouvre. Il y en a toujours un :
 * passé le dernier fond, chaque strate apporte Une strate de plus — le puits n'a pas de fond.
 */
export function prochainPalier(profondeur: number): ProchainPalier {
  const p = Math.max(0, Math.floor(profondeur))
  // L'entrée de la strate suivante, à partir de celle qu'Une strate de plus compte la première.
  const strate = Math.max(strateDe(p).rang + 1, PREMIERE_STRATE_QUI_SE_COMPTE)
  const deLaStrate = strateDeRang(strate).debut
  const unePalier = PALIERS_UNE_FOIS.find(x => x > p)
  const palier = unePalier === undefined ? deLaStrate : Math.min(unePalier, deLaStrate)
  const cadeaux = [...(UNE_FOIS.get(palier) ?? [])]
  if (palier === deLaStrate) cadeaux.push({ sorte: 'trophee', nom: STRATE_DE_PLUS })
  return { palier, cadeaux }
}
