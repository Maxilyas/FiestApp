// Le modèle du calibrage du Cabinet (`scripts/calibrage-cabinet.ts`), sa carte
// Miser : la mise se décide vers le seuil, sur les parties mêmes de « sans
// carte », et ne fait jamais moins. Coupé de `cabinet-calibrage-cartes.test.ts`
// le 30 novembre 2026, sans rien changer à l'épreuve : ce fichier y durait 61 s
// sur un run vert, et la CI l'a vu passer ses deux minutes, lancé en même temps
// que `cabinet-calibrer-le-musee.test.ts`, de sa tranche — deux calibrages qui
// se disputent le processeur, chacun deux fois plus lent (règle `tests.md`).
//
// Son nom le range entre `une-fin` et `univers-nommes`, pas près des autres
// calibrages : la CI répartit les fichiers par leur rang (`--tranche`), et un
// nom en `cabinet-calibr…` décalait d'une tranche les quelque quatre cents
// fichiers qui le suivent — essayé au relevé, la mise tombait dans celle de
// `cabinet-calibrage.test.ts`, le plus lourd. Ici, elle rejoint la tranche du
// plus léger des calibrages, `cabinet-calibrage-modele.test.ts`, et ne décale
// que les quatre derniers fichiers, légers. Chaque tranche porte alors de 65 à
// 71 s de calibrage du Cabinet.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as BAREME from '../../shared/cabinet/bareme'
import { JEUX, CLES_DES_JEUX } from '../../shared/cabinet/jeux/regle'
import { POUVOIRS } from '../../shared/cabinet/pouvoirs'
import { calibrer, partAvecLaCarte } from './calibrage-du-cabinet'

test('Miser se décide vers le seuil, la mise gardée pour la manche où elle mène le plus près : jamais moins que sans carte', async () => {
  // La mise se jugeait à la moyenne, puis sur des manches tirées l'une après l'autre d'une loi moyenne, la manche misée
  // lue sur des parties pour dorer : au Filet, qui adapte son filet à la partie, la règle faisait moins que ne jamais
  // miser, et à l'Éclair, Miser 3 menait le moyen à une commune 58 fois sur 100, contre 85 sans carte. Elle se décide
  // désormais sur la programmation qui choisit le reste (`Avenir`), et chaque carte se mesure sur les parties mêmes de
  // « sans carte » : la mise ne fait jamais moins, à quelques divergences près — une partie misée ne se joue plus pareil.
  const joueurs = ['moyen', 'complétionniste']
  const { code, sortie, erreurs } = await calibrer(['--sections', 'cartes', '--pouvoirs', 'miser', '--joueurs', joueurs.join(','), '--mesures', '400'])
  assert.equal(code, 0, erreurs)
  const pertes: string[] = []
  for (const seuil of new Set(Object.values(BAREME.SEUILS_DES_RARETES))) {
    for (const jeu of CLES_DES_JEUX) {
      for (const joueur of joueurs) {
        const sans = partAvecLaCarte(sortie, seuil, JEUX[jeu].nom, joueur, null)
        for (const force of [1, 2, 3] as const) {
          const avec = partAvecLaCarte(sortie, seuil, JEUX[jeu].nom, joueur, POUVOIRS.miser.nom, force)
          if (avec < sans - 0.02) pertes.push(`${JEUX[jeu].nom}, ${joueur}, au moins ${seuil} : Miser ${force} ${avec}, sans carte ${sans}`)
        }
      }
    }
  }
  assert.deepEqual(pertes, [])
  // La manche misée se joue pour ses trois étoiles : parier au Pari, le petit filet. Vers l'épique, la mise est le
  // chemin — gardée ou lancée large, la manche misée ne vaudrait rien, et la mise ne servirait pas. Dix points d'épiques
  // de plus au moins à +4 ; à +3, depuis le 26 octobre 2026, la manche misée parfaite ne fait plus seule une épique, et
  // l'épique tire le difficile : cinq au moins — de 3 à 13 % au Pari, de 21 à 45 au Filet, sur les quatre cents parties
  // de cette mesure. Le calibrage complet, à cent parties par mesure, en lit 3 à 8 et 25 à 48 (`baremes.md`) : à cent,
  // le bruit couvre la moitié de l'écart du Pari, et la borne ne se lit qu'à quatre cents.
  const epique = BAREME.SEUILS_DES_RARETES.epique
  for (const jeu of [JEUX.pari.nom, JEUX.filet.nom]) {
    const sans = partAvecLaCarte(sortie, epique, jeu, 'moyen', null)
    const avec = partAvecLaCarte(sortie, epique, jeu, 'moyen', POUVOIRS.miser.nom, 3)
    assert.ok(avec > sans + 0.05, `${jeu}, le moyen vers l'épique : Miser 3 ${avec}, sans carte ${sans}`)
  }
})
