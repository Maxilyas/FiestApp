// L'Invasion qui commence, sur l'accueil (le propriétaire, le 6 décembre
// 2026 : « Onglet qui apparaît et annonce sur l'accueil ») : à la place de
// l'affiche d'une nouveauté, ses mesures et sa place — l'accueil tient sur un
// écran (règle `profil.md`), et ses règles lisent `.affiche` —, comme le
// bandeau du Grand Prix. Tant que la saison est ouverte et qu'il n'a pas vu
// son tutoriel (`ProfilDAccueil.invasion`) : la carte l'ouvre en premier, et
// le serveur le retient — le bandeau s'en va de lui-même. Tout le bandeau
// mène à la carte. Léger : ni la carte ni ses règles, les figures seules.

import { FigureDeLInvasion } from './FigureDeLInvasion'

export function BandeauDeLInvasion() {
  return (
    <section className="affiche affiche-bandeau inv-bandeau" aria-labelledby="inv-bandeau-titre">
      <div className="affiche-scene inv-bandeau-scene" aria-hidden="true">
        <FigureDeLInvasion qui="vaisseau" className="inv-bandeau-vaisseau" />
        <FigureDeLInvasion qui="amnesien" className="inv-bandeau-amnesien" />
      </div>
      <p className="affiche-sur">Alerte</p>
      <h2 className="affiche-titre" id="inv-bandeau-titre">
        L’Invasion a commencé
      </h2>
      <p className="affiche-phrase">Les Amnésiens dévorent le savoir du monde : repoussons-les, tous ensemble.</p>
      <div className="affiche-gestes">
        <a className="affiche-aller" href="/campagne#invasion">
          <span className="affiche-aller-texte">
            <span className="affiche-aller-ligne">Défendre la Terre</span>
          </span>
        </a>
      </div>
    </section>
  )
}
