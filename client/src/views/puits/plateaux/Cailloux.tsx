import { PRISES_DE_DUDENEY, type CoupDeCailloux, type EtatDeCailloux, type FicheDeCailloux } from '../../../../../shared/puits/moules/cailloux'
import type { PropsDuPlateau } from './plateau'

const pluriel = (n: number) => (n > 1 ? `${n} cailloux` : `${n} caillou`)

/** Une main : ce que tient l'un des deux, en cailloux et en parité. */
function Main({ classe, nom, sous, tient, auTrait }: { classe: string; nom: string; sous: string; tient: number; auTrait: boolean }) {
  return (
    <div className={`pz-cx-main ${classe}${auTrait ? ' pz-cx-trait' : ''}`}>
      <span className="pz-cx-qui">
        {nom}
        <small>{sous}</small>
      </span>
      <span className="pz-cx-pris" aria-hidden="true">
        {Array.from({ length: tient }, (_, i) => (
          <i key={i} />
        ))}
      </span>
      <span className={tient % 2 ? 'pz-cx-tient pz-cx-impair' : 'pz-cx-tient'}>
        <b>{tient}</b>
        {tient % 2 ? 'impair' : 'pair'}
      </span>
    </div>
  )
}

/**
 * Un tas de cailloux, et trois façons d'en prendre : chaque toucher est un
 * coup, rien à tenir en main. Le Sphinx a sa main en haut, le joueur la sienne
 * en bas ; la salle montre un instant le tas d'avant la riposte, figé. Les trois
 * poignées sont celles de la fiche : un tas tiré en a souvent d'autres que celle
 * de Dudeney.
 */
export function PlateauDeCailloux({ f, e, agir, fige }: PropsDuPlateau<FicheDeCailloux, EtatDeCailloux, CoupDeCailloux>) {
  const prises = f.prises ?? PRISES_DE_DUDENEY
  const fin = !e.reste
  return (
    <div className="pz-cx">
      <Main classe="pz-cx-lui" nom="Le Sphinx" sous={e.dernier ? `vient d’en prendre ${e.dernier}` : fin || e.aMoi ? 'attend' : 'réfléchit…'} tient={e.lui} auTrait={!fin && !e.aMoi} />
      <div className="pz-cx-tas" role="img" aria-label={e.reste ? `Le tas : ${pluriel(e.reste)}` : 'Le tas est vide'}>
        {Array.from({ length: e.reste }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <p className="pz-cx-reste">
        <b>{e.reste ? (e.reste > 1 ? `Il en reste ${e.reste}.` : 'Il n’en reste qu’un.') : 'Le tas est vide.'}</b> À la fin, qui tient l’impair gagne.
      </p>
      <Main classe="pz-cx-moi" nom="Toi" sous={fin ? 'le tas est vide' : e.aMoi ? 'à toi de prendre' : 'tu attends'} tient={e.moi} auTrait={!fin && e.aMoi} />
      <div className="pz-cx-prises">
        {prises.map(t => (
          <button key={t} type="button" className="pz-bouton" aria-label={`En prendre ${t}`} disabled={fige || !e.aMoi || t > e.reste} onClick={() => agir({ prend: t })}>
            En prendre {t}
          </button>
        ))}
      </div>
    </div>
  )
}
