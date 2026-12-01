import { useId } from 'react'
import { coule, minutes, type CoupDeSabliers, type EtatDeSabliers, type FicheDeSabliers } from '../../../../../shared/puits/moules/sabliers'
import type { PropsDuPlateau } from './plateau'

/**
 * Des sabliers : on en touche un pour le retourner, on laisse couler, on dit
 * « je commence » puis « c’est maintenant ». Rien à tenir en main — chaque
 * toucher est un coup. Le nom d’un sablier ne change pas : ce qu’il contient se
 * dit à part, en description, pour qui ne le voit pas.
 */
export function PlateauDeSabliers({ f, e, agir, fige }: PropsDuPlateau<FicheDeSabliers, EtatDeSabliers, CoupDeSabliers>) {
  const id = useId()
  const grand = Math.max(...f.sabliers)
  const fini = fige || e.dit
  const bulbe = (ou: 'haut' | 'bas', cap: number, n: number, i: number) => (
    <span className={`pz-sb-bulbe pz-sb-${ou}`} style={{ height: Math.round(22 + (34 * cap) / grand) }}>
      <i className="pz-sb-sable" style={{ height: `${(100 * n) / cap}%` }} />
      {ou === 'bas' && e.haut[i]! > 0 && <i className="pz-sb-filet" />}
    </span>
  )
  return (
    <div className="pz-sb">
      <p className="pz-sb-tete">
        <span>
          Le but : <b>{f.cible} min</b>
        </span>
        <span className="pz-sb-temps">
          {e.parti ? (
            <>
              Depuis ton départ : <b>{e.t} min</b>
            </>
          ) : (
            'Le compte n’a pas commencé.'
          )}
        </span>
      </p>
      <div className="pz-sb-rang">
        {f.sabliers.map((cap, i) => {
          const haut = e.haut[i]!
          return (
            <button key={i} type="button" className="pz-sb-sablier" aria-label={`Retourner le sablier ${i + 1}, de ${minutes(cap)}`} aria-describedby={`${id}-${i}`} disabled={fini} onClick={() => agir({ retourne: [i] })}>
              <span id={`${id}-${i}`} className="pz-sb-lu">
                {haut} en haut, {cap - haut} en bas
              </span>
              <small aria-hidden="true">Sablier de {cap} min</small>
              <span className="pz-sb-verre" aria-hidden="true">
                {bulbe('haut', cap, haut, i)}
                <b>
                  {haut}
                  <small>en haut</small>
                </b>
                {bulbe('bas', cap, cap - haut, i)}
                <b>
                  {cap - haut}
                  <small>en bas</small>
                </b>
              </span>
              <span className="pz-sb-geste" aria-hidden="true">
                {haut > 0 ? 'il coule · ↻ retourner' : '↻ retourner'}
              </span>
            </button>
          )
        })}
      </div>
      <div className="pz-sb-gestes">
        <button type="button" disabled={fini} onClick={() => agir({ retourne: f.sabliers.map((_, i) => i) })}>
          {f.sabliers.length > 2 ? 'Les retourner tous' : 'Retourner les deux'}
          <small>au même instant</small>
        </button>
        {/* Sans préparation, rien ne coule avant « Je commence » : le bouton le dit plutôt que de laisser le refus le dire. */}
        <button type="button" disabled={fini || !coule(e) || (f.sansPreparation && !e.parti)} onClick={() => agir({ attend: true })}>
          Laisser couler
          <small>{f.sansPreparation && !e.parti ? 'après « Je commence »' : 'jusqu’à un sablier vide'}</small>
        </button>
      </div>
      <div className="pz-sb-pose">
        {e.parti ? (
          <button key="maintenant" type="button" className="pz-bouton" disabled={fini} onClick={() => agir({ maintenant: true })}>
            C’est maintenant !
          </button>
        ) : (
          <button key="commence" type="button" className="pz-bouton" disabled={fige} onClick={() => agir({ commence: true })}>
            Je commence
          </button>
        )}
      </div>
    </div>
  )
}
