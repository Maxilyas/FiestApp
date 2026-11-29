import { METRES_PAR_PALIER, ORDRE_DES_SOCLES, SOCLES, pluriel } from '../../../../shared/puits/socle'
import type { EnigmeProposee, PageDuPuits } from '../../../../shared/puits/vues'
import { Icon } from '../../components/Icon'
import { espacesFines } from '../../format'
import { EtoilesDuPuits, Glyphe, Points } from './Pieces'

// Les deux écrans où l'on choisit une énigme : la margelle — sa profondeur et
// les trois cordes de son palier — et l'atelier, où chaque énigme écrite se
// joue dans l'ordre qu'on veut, sans faire descendre.

const nomDuMoule = (page: PageDuPuits, cle: string) => page.moules.find(m => m.cle === cle)?.nom ?? ''

/** Le puits : où il en est, et trois cordes — trois énigmes de moules différents, de la plus sage à la plus dure. */
export function Margelle({
  page,
  occupe,
  onCorde,
  onReprendre,
  onAtelier,
  onAutresCordes,
}: {
  page: PageDuPuits
  /** Une demande est en route : rien ne part deux fois. */
  occupe: boolean
  onCorde: (rang: number) => void
  onReprendre: () => void
  onAtelier: () => void
  onAutresCordes: () => void
}) {
  const resolues = Object.values(page.faites).filter(x => x.e === 'or').length
  const enCours = page.partie ? [...page.cordes, ...page.atelier].find(e => e.enigme === page.partie!.enigme) : undefined
  return (
    <div className="pz-puits pz-vue">
      <a className="pz-sortie" href="/">
        <Icon name="arrow-left" />
        Accueil
      </a>
      <p className="pz-sourcil">Le puits du Sphinx</p>
      <h1 tabIndex={-1}>{page.profondeur ? `Palier ${page.profondeur}` : 'La margelle'}</h1>
      {/* Sur la margelle, une énigme laissée en route : « Reprendre » prend la place de la consigne, que le Sphinx dit déjà. */}
      {(page.profondeur > 0 || !page.partie) && (
        <p className="pz-fond">
          {page.profondeur ? (
            <>
              <b>{page.profondeur * METRES_PAR_PALIER} m</b> sous le sable · {pluriel(resolues, 'énigme résolue', 'énigmes résolues')}
            </>
          ) : (
            'Trois cordes, trois énigmes. Choisis la tienne.'
          )}
        </p>
      )}
      {page.partie && (
        <button type="button" className="pz-reprendre" disabled={occupe} onClick={onReprendre}>
          Reprendre{enCours ? espacesFines(` : ${enCours.titre}`) : ' ton énigme'}
        </button>
      )}
      <div className="pz-margelle">
        {page.cordes.map((c, i) => (
          <button key={c.enigme} type="button" className="pz-corde" disabled={occupe} onClick={() => onCorde(i)}>
            <Glyphe moule={c.moule} taille={30} />
            <span className="pz-cat">{nomDuMoule(page, c.moule)}</span>
            <span className="pz-nom">{espacesFines(c.titre)}</span>
            <Points niveau={c.niveau} />
            <span className="pz-chute">↓ {pluriel(c.chute, 'palier')}</span>
          </button>
        ))}
      </div>
      <div className="pz-portes">
        <button type="button" className="pz-porte" disabled={occupe} onClick={onAtelier}>
          <Icon name="book" />
          L’atelier · {pluriel(page.atelier.length, 'énigme')}
        </button>
        <button type="button" className="pz-porte" disabled={occupe} onClick={onAutresCordes}>
          D’autres cordes
        </button>
      </div>
      {page.ouvertPar?.nom && <p className="pz-descelle">Descellé par {page.ouvertPar.nom}, le premier à tenir ses douze maîtres.</p>}
    </div>
  )
}

/** L'atelier : toutes les énigmes écrites, rangées par socle puis par moule ; un moule qui en tire sans fin le propose. */
export function Atelier({
  page,
  occupe,
  onEnigme,
  onTirer,
  onRetour,
}: {
  page: PageDuPuits
  occupe: boolean
  onEnigme: (enigme: string) => void
  onTirer: (moule: string) => void
  onRetour: () => void
}) {
  const tireurs = page.moules.filter(m => m.tire).length
  const ligne = (e: EnigmeProposee) => {
    const faite = page.faites[e.enigme]
    return (
      <li key={e.enigme}>
        <button type="button" className={faite ? `pz-ligne pz-ligne-${faite.e}` : 'pz-ligne'} disabled={occupe} onClick={() => onEnigme(e.enigme)}>
          <Glyphe moule={e.moule} taille={22} />
          <span>
            <span className="pz-nom">{espacesFines(e.titre)}</span>
            <span className="pz-detail">{espacesFines(e.source)}</span>
          </span>
          {faite?.e === 'or' ? <EtoilesDuPuits n={faite.etoiles} /> : <Points niveau={e.niveau} />}
        </button>
      </li>
    )
  }
  return (
    <div className="pz-atelier pz-vue">
      <div className="pz-atelier-tete">
        <button type="button" className="pz-retour" aria-label="Revenir au puits" disabled={occupe} onClick={onRetour}>
          <Icon name="arrow-left" />
        </button>
        <div>
          <h1 tabIndex={-1}>L’atelier</h1>
          <p className="pz-fond">
            {pluriel(page.atelier.length, 'énigme écrite', 'énigmes écrites')}
            {tireurs > 0 && ` ; ${pluriel(tireurs, 'moule en tire', 'moules en tirent')} d’autres sans fin`}. Ici, rien ne fait descendre.
          </p>
        </div>
      </div>
      {ORDRE_DES_SOCLES.map(cle => {
        const moules = page.moules.filter(m => m.socle === cle)
        if (!moules.length) return null
        return (
          <section key={cle}>
            <div className="pz-socle">
              <h2 className="pz-sourcil">{SOCLES[cle].nom}</h2>
              <span>{SOCLES[cle].dit}</span>
            </div>
            <ul className="pz-liste">
              {moules.flatMap(m => [
                ...page.atelier.filter(e => e.moule === m.cle).map(ligne),
                m.tire ? (
                  <li key={`tirer-${m.cle}`}>
                    <button type="button" className="pz-ligne" disabled={occupe} onClick={() => onTirer(m.cle)}>
                      <Glyphe moule={m.cle} taille={22} />
                      <span>
                        <span className="pz-nom">En tirer une autre</span>
                        <span className="pz-detail">{m.nom} · le Sphinx en fabrique sans fin</span>
                      </span>
                      <span className="pz-infini" aria-hidden="true">
                        ∞
                      </span>
                    </button>
                  </li>
                ) : null,
              ])}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
