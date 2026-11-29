import type { CoupDeSarcophage, SarcophageVu, SarcophageVue } from '../../../../../shared/puits/secrets/sarcophage'
import { DessinDeMoule } from './glyphes'
import type { PropsDuPlateau } from './plateau'

/**
 * Le sarcophage caché : une grille de dalles, chacune un coup. Le Sphinx dit à
 * combien de pas on en est ; à zéro pas, c'est la bonne dalle. Le plateau ne
 * connaît ni la cachette ni le mensonge : il dessine les pas qu'on lui a dits.
 * Une dalle touchée se dit par `aria-pressed` — son nom, sa rangée et sa
 * colonne, ne change pas — et sa réponse se lit par `aria-describedby`.
 */
export function PlateauDeSarcophage({ f, e, agir, fige }: PropsDuPlateau<SarcophageVue, SarcophageVu, CoupDeSarcophage>) {
  // La grille et sa ligne d'état tiennent ensemble dans le cadre : en 7 × 7, une dalle fait encore 41 pixels.
  const cote = Math.min(56, Math.floor((328 - 4 * (f.large - 1)) / f.large), Math.floor((340 - 24 - 4 * (f.haut - 1)) / f.haut))
  const reste = f.coupsMax - e.touches.length
  const dalle = (c: number) => {
    const t = e.touches.find(x => x.c === c)
    const ou = `Rangée ${Math.floor(c / f.large) + 1}, colonne ${(c % f.large) + 1}`
    const trouve = t?.d === 0
    return (
      <button
        key={c}
        type="button"
        className={trouve ? 'pz-sa-dalle pz-sa-trouve' : t ? 'pz-sa-dalle pz-sa-vue' : 'pz-sa-dalle'}
        aria-label={ou}
        aria-pressed={!!t}
        aria-describedby={t ? `pz-sa-dit-${c}` : undefined}
        disabled={fige || !!t}
        onClick={() => agir({ touche: c })}
      >
        {trouve ? <DessinDeMoule moule="sarcophage" taille={Math.round(cote * 0.62)} /> : t ? String(t.d) : null}
        {t && (
          <span id={`pz-sa-dit-${c}`} className="pz-sa-cache">
            {trouve ? 'le sarcophage' : `à ${t.d} pas`}
          </span>
        )}
      </button>
    )
  }
  return (
    <div className="pz-sa">
      <div className="pz-sa-grille" style={{ gridTemplateColumns: `repeat(${f.large}, ${cote}px)`, ['--pz-sa-cote' as string]: `${cote}px` }} role="group" aria-label={`${f.large * f.haut} dalles, ${f.haut} rangées de ${f.large}`}>
        {Array.from({ length: f.large * f.haut }, (_, c) => dalle(c))}
      </div>
      <p className="pz-sa-etat">
        <span>{reste > 1 ? <>Encore <b>{reste} touches</b>.</> : reste === 1 ? <b>Dernière touche.</b> : 'Plus de touche.'}</span>
        {f.menteur && <span>Une réponse peut mentir d’un pas.</span>}
      </p>
    </div>
  )
}
