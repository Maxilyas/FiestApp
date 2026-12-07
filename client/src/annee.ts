import { aLaDemande } from './aLaDemande'

// « Ton année », ce qui s'en lit hors de sa page — sans rien faire venir d'elle :
// la carrière du profil le lit pour son lien, et l'accueil anonyme ne
// télécharge rien de l'année.

// Sa feuille, ses couleurs franches et ses effets (`views/AnneeApp.tsx`).
// Jamais importée par un composant : rendu dans Node par une épreuve, l'import
// d'une feuille lève. La page l'attend avant de montrer ses histoires, pour
// qu'elles ne paraissent pas nues.
export const lesFeuillesDeLAnnee = aLaDemande(() => import('./views/annee/annee.css').then(() => true as const))

/** L'année qu'on montre : celle de décembre, de février à décembre, et en janvier l'année passée — la règle du serveur (`plan.md`, `anneeMontree`). */
export const anneeMontree = (maintenant: Date) => (maintenant.getMonth() === 0 ? maintenant.getFullYear() - 1 : maintenant.getFullYear())

/**
 * Le lien discret sous « Ma carrière » : seulement quand la page s'ouvre à lui
 * (`fermeePourMoi('annee')` null) — bientôt disponible ou en maintenance, rien.
 */
export const versTonAnnee = (fermee: 'maintenance' | 'bientot' | null, annee: number): string | null => (fermee ? null : `Revoir ton année ${annee}`)
