// L'Invasion sur l'accueil : son annonce, et son épingle.
//
// L'annonce (le propriétaire, le 6 décembre 2026 : « Onglet qui apparaît et
// annonce sur l'accueil ») prend la place de l'affiche d'une nouveauté, ses
// mesures et sa place — l'accueil tient sur un écran (règle `profil.md`), et
// ses règles lisent `.affiche` —, comme le bandeau du Grand Prix. Tant que la
// saison est ouverte et qu'il n'a pas vu son tutoriel
// (`ProfilDAccueil.invasion`) : la carte l'ouvre en premier, et le serveur le
// retient — le bandeau s'en va de lui-même. Tout le bandeau mène à la page.
//
// L'épingle (le 7 décembre 2026 ; le propriétaire : « Ce que je ne veux pas
// c'est surcharger l'accueil qui je trouve est déjà bien rempli pour un
// néophyte. Par contre si c'est une pastille comme par exemple le sphinx, ça
// pourrait m'aller ») : un Amnésien dans son médaillon, à droite du nom de
// « Seul », entre deux cartes, sur aucun bouton — celle du Sphinx est à
// « Entre amis » —, un point d'or quand un assaut l'attend. Dans les jours de
// la saison seulement, comme l'annonce. Légers l'un et l'autre : ni la carte
// ni ses règles, les figures seules.

import { FigureDeLInvasion } from './FigureDeLInvasion'
import { PAGE_DE_L_INVASION } from '../../../shared/depart'
import type { InvasionEnVue } from '../../../shared/invasion'

/**
 * L'annonce de l'accueil : celle de la saison, tant qu'il n'a pas vu le tutoriel ; puis, le jour d'une bataille et
 * tant qu'un assaut l'attend, celle de la bataille (« Bataille aujourd'hui : la Grèce »), à la même place, aux mêmes
 * mesures — un bandeau d'affiche, que l'accueil sait tenir. Les mots de la bataille viennent du serveur
 * (`InvasionEnVue.bataille`) : la carte n'entre pas dans l'accueil.
 */
export function BandeauDeLInvasion({ bataille }: { bataille?: InvasionEnVue['bataille'] }) {
  return (
    <section className={'affiche affiche-bandeau inv-bandeau' + (bataille ? ' inv-bandeau-bataille' : '')} aria-labelledby="inv-bandeau-titre">
      <div className="affiche-scene inv-bandeau-scene" aria-hidden="true">
        <FigureDeLInvasion qui={bataille ? 'colosse' : 'vaisseau'} className="inv-bandeau-vaisseau" />
        <FigureDeLInvasion qui="amnesien" className="inv-bandeau-amnesien" />
      </div>
      <p className="affiche-sur">{bataille ? 'L’Invasion' : 'Alerte'}</p>
      <h2 className="affiche-titre" id="inv-bandeau-titre">
        {bataille ? (bataille.lieu ? `Bataille aujourd’hui\u00a0: ${bataille.lieu}` : `Bataille aujourd’hui\u00a0: ${bataille.theme}`) : 'L’Invasion a commencé'}
      </h2>
      <p className="affiche-phrase">
        {bataille
          ? `${bataille.lieu ? `${bataille.theme}. ` : ''}À minuit, jauge pleine : tout tombe ${bataille.tombe}.`
          : 'Les Amnésiens dévorent le savoir du monde : repoussons-les, tous ensemble.'}
      </p>
      <div className="affiche-gestes">
        <a className="affiche-aller" href={PAGE_DE_L_INVASION}>
          <span className="affiche-aller-texte">
            <span className="affiche-aller-ligne">{bataille ? 'Rejoindre la bataille' : 'Défendre la Terre'}</span>
          </span>
        </a>
      </div>
    </section>
  )
}

/** L'épingle de l'Invasion, à côté du nom de « Seul » : la page de la saison, et son point d'or quand un assaut l'attend. */
export function EpingleDeLInvasion({ point }: { point: boolean }) {
  return (
    <a className="inv-epingle" href={PAGE_DE_L_INVASION} aria-label={point ? 'L’Invasion : un assaut t’attend' : 'L’Invasion'}>
      <span className="inv-epingle-rond" aria-hidden="true">
        <FigureDeLInvasion qui="amnesien" className="inv-epingle-figure" />
      </span>
      {point && <b className="inv-epingle-point" aria-hidden="true" />}
    </a>
  )
}
