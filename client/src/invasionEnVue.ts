// L'onglet de l'Invasion ne paraît que dans ses jours (`saisonEnVue`,
// `shared/invasion.ts`) : de l'ouverture d'une saison à trois jours après sa
// fin. La page des sentiers s'ouvre avant que le serveur ne l'ait dit
// (`PageDesSentiersEnChemin`) : ce téléphone retient ce qu'il en a lu en
// dernier — sur l'accueil ou les sentiers —, pour que la barre des volets ne
// saute pas sous le doigt à chaque visite. Sans rien d'importé : l'accueil le
// lit avec son bandeau.

const CLE = 'quizz.invasion.onglet'

/** L'onglet de l'Invasion était-il là à la dernière lecture, sur ce téléphone. */
export function ongletRetenu(): boolean {
  try {
    return localStorage.getItem(CLE) === '1'
  } catch {
    return false
  }
}

export function retenirLOnglet(visible: boolean): void {
  try {
    if (visible) localStorage.setItem(CLE, '1')
    else localStorage.removeItem(CLE)
  } catch {
    // Des cookies bloqués : la barre attendra le serveur à chaque visite.
  }
}
