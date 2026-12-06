import { gardiens, type CoupDesGardiens, type EtatDesGardiens, type FicheDesGardiens, type SorteDeGardien } from '../../../../../shared/puits/moules/gardiens'

/**
 * « Qui garde cette salle ? » : une scène par gardien, et une pour ce qu'ils se font l'un à l'autre. Chacune est une
 * **petite salle fabriquée pour lui** — jamais une salle du Livre —, où il fait ce qu'il fait, en boucle, pendant que
 * le Sphinx dit sa règle. Demandé par le propriétaire en jouant la maquette, le 6 décembre 2026 : « une explication
 * disponible sur les différents types, que ce soit visuel ».
 *
 * Seules la salle et la suite des pas sont écrites ici. **Les images sortent de la règle même** (`gardiens.jouer`) : ce
 * que l'exemple montre est ce que le jeu fait, et une règle retouchée le retouche avec elle — elle est à livre ouvert,
 * dans `shared/`. `puits-ecran.test.ts` vérifie que chaque scène montre bien ce que sa réplique annonce.
 */
export type SceneDesGardiens = SorteDeGardien | 'ecran'
export const ORDRE_DES_SCENES: readonly SceneDesGardiens[] = ['rondier', 'girouette', 'curieux', 'ecran']

const attendre = (n: number): CoupDesGardiens['va'][] => Array<CoupDesGardiens['va']>(n).fill('reste')
/** Cinq cases sur trois : de quoi voir une rangée entière, sans rien de plus. */
const salle = { id: 'exemple-des-gardiens', moule: 'gardiens', niveau: 1, titre: '', source: '', recit: [], regle: '', noir: true, large: 5, haut: 3 } as const

export const SCENES_DES_GARDIENS: Readonly<
  Record<
    SceneDesGardiens,
    {
      /** Ce que le Sphinx dit : deux lignes de sa boîte au plus. */
      dit: string
      /** La scène en mots, sous la salle — et pour qui ne la voit pas. */
      mots: string
      f: FicheDesGardiens
      /** Les pas de l'explorateur, d'image en image. */
      gestes: readonly CoupDesGardiens['va'][]
      /** L'explorateur n'y est pas montré : la scène ne parle que du gardien. */
      sansJoueur?: true
    }
  >
> = {
  rondier: {
    dit: 'Le rondier fait sa ronde. Il attrape devant lui.',
    mots: 'Sa ronde, toujours la même. En rouge, la case devant lui : y finir son tour, c’est être pris.',
    f: { ...salle, piliers: [], entree: 14, sortie: 4, gardiens: [{ ronde: [0, 1, 2, 7, 6, 5] }] },
    gestes: attendre(5),
    sansJoueur: true,
  },
  girouette: {
    dit: 'La girouette tourne sur place, et voit sa rangée.',
    mots: 'Un quart de tour à chaque tour, vers sa droite. En rouge, sa rangée devant elle, jusqu’au pilier : pris.',
    f: { ...salle, piliers: [9], entree: 14, sortie: 4, gardiens: [], girouettes: [{ poste: 7, regard: 'h' }] },
    gestes: attendre(3),
    sansJoueur: true,
  },
  curieux: {
    dit: 'Le curieux vient voir ce qu’il aperçoit, puis rentre.',
    mots: 'En mauve, là où il te voit de loin : il vient, regarde un tour, puis rentre. En rouge, devant lui : pris.',
    f: { ...salle, piliers: [], entree: 0, sortie: 14, gardiens: [], curieux: [{ poste: 9, regard: 'g' }] },
    gestes: ['b', 'h', ...attendre(10)],
  },
  ecran: {
    dit: 'Un gardien ne voit pas à travers un autre.',
    mots: 'La rangée de la girouette s’arrête au rondier qui passe : derrière lui, tu es caché.',
    f: { ...salle, piliers: [], entree: 9, sortie: 14, gardiens: [{ ronde: [2, 7, 12, 7] }], girouettes: [{ poste: 5, regard: 'h' }] },
    gestes: attendre(3),
  },
}

/**
 * Les images d'une scène : le départ, puis l'état après chaque pas — juste ce qu'il faut pour que la boucle se referme
 * sans redire une image (un tour de ronde, quatre quarts de tour), le curieux marquant un temps à son poste.
 */
export function imagesDe(scene: SceneDesGardiens): EtatDesGardiens[] {
  const { f, gestes } = SCENES_DES_GARDIENS[scene]
  const images = [gardiens.depart(f, 0)]
  for (const va of gestes) {
    const r = gardiens.jouer(f, images[images.length - 1]!, { va })
    if (r.etat) images.push(r.etat)
  }
  return images
}

/**
 * Les scènes d'une salle : ses gardiens, et « l'un cache l'autre » dès qu'ils sont deux et que l'un voit loin. Rien
 * pour une salle de toujours : son rouge et ses pointillés disent déjà tout.
 */
export function scenesDeLaSalle(f: FicheDesGardiens): SceneDesGardiens[] {
  if (!f.noir) return []
  const loin = (f.girouettes?.length ?? 0) + (f.curieux?.length ?? 0)
  return ORDRE_DES_SCENES.filter(s => (s === 'rondier' ? f.gardiens.length > 0 : s === 'girouette' ? !!f.girouettes?.length : s === 'curieux' ? !!f.curieux?.length : loin > 0 && f.gardiens.length + loin > 1))
}
