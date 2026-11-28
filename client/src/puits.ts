import { aLaDemande } from './aLaDemande'

// Le puits du Sphinx, ce que sa page charge à part (`views/PuitsApp.tsx`).
//
// Ses deux feuilles : celle du Sphinx — sa boîte, sa nuit, sa police pixel
// (`components/sphinx.css`) — et la sienne. Jamais importées par un composant :
// rendu dans Node par une épreuve, l'import d'une feuille lève. La page les
// attend avant de montrer sa scène, pour que la boîte ne paraisse pas nue.
export const lesFeuillesDuPuits = aLaDemande(() => Promise.all([import('./components/sphinx.css'), import('./views/puits/puits.css')]).then(() => true as const))
