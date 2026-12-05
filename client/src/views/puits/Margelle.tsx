import { useState, type CSSProperties } from 'react'
import { strateDe } from '../../../../shared/puits/strates'
import { Carotte } from '../../components/Carotte'
import { METRES_PAR_PALIER, ORDRE_DES_SOCLES, SOCLES, SORTES_DE_CORDES, genreFini, pluriel, type Niveau } from '../../../../shared/puits/socle'
import { ditLeProchain, type EnigmeProposee, type PageDuPuits } from '../../../../shared/puits/vues'
import { Icon } from '../../components/Icon'
import { espacesFines } from '../../format'
import { EtoilesDuPuits, Glyphe, Points } from './Pieces'

// Les deux écrans où l'on choisit une énigme : la margelle — sa profondeur et
// les trois cordes de son palier — et l'atelier, où chaque énigme écrite se
// joue dans l'ordre qu'on veut — et fait descendre d'un palier la première
// fois qu'on la trouve —, puis celles que le Sphinx invente, sans fin.

const nomDuMoule = (page: PageDuPuits, cle: string) => page.moules.find(m => m.cle === cle)?.nom ?? ''
const sorteDuMoule = (page: PageDuPuits, cle: string) => page.moules.find(m => m.cle === cle)?.sorte
const NIVEAUX: readonly Niveau[] = [1, 2, 3, 4, 5]

/** Le puits : où il en est, trois cordes — trois énigmes de moules différents, de la plus sage à la plus dure — et celle que le Sphinx invente. */
export function Margelle({
  page,
  occupe,
  onCorde,
  onInventee,
  onReprendre,
  onEnRoute,
  onAtelier,
  onAutresCordes,
  onClassement,
  onProchain,
}: {
  page: PageDuPuits
  /** Une demande est en route : rien ne part deux fois. */
  occupe: boolean
  onCorde: (rang: number) => void
  /** « Le Sphinx en invente une » : la quatrième corde. */
  onInventee: () => void
  /** Rouvrir une énigme laissée en route, là où elle en était. */
  onReprendre: (partie: string) => void
  /** Plusieurs énigmes attendent : l'atelier les range en tête. */
  onEnRoute: () => void
  onAtelier: () => void
  onAutresCordes: () => void
  /** « Classement » : les plus profonds. */
  onClassement: () => void
  /** La prochaine récompense touchée : le Sphinx dit ce que son palier ouvre. */
  onProchain?: () => void
}) {
  const resolues = Object.values(page.faites).filter(x => x.e === 'or').length
  const enRoute = new Set(page.enRoute.map(e => e.enigme))
  const seule = page.enRoute.length === 1 ? page.enRoute[0]! : null
  // Sa strate (les strates du puits, le 29 novembre 2026 au soir) : son nom à la place du sourcil, sa couleur dans la
  // lueur du puits et sur sa margelle, sa carotte à côté du palier — rien qui ajoute une ligne : la margelle tient en
  // 360 × 640 à quelques pixels. Sur la margelle même, avant le premier palier, le puits garde son nom.
  const strate = page.profondeur > 0 ? strateDe(page.profondeur) : null
  return (
    <div className="pz-puits pz-vue" style={strate ? ({ '--pz-strate': strate.teinte } as CSSProperties) : undefined}>
      {/* Sur la ligne de « Accueil », pas dessous : la margelle tient en 360 × 640 au pixel près. */}
      <div className="pz-barre">
        <a className="pz-sortie" href="/">
          <Icon name="arrow-left" />
          Accueil
        </a>
        <button type="button" className="pz-classement" disabled={occupe} onClick={onClassement}>
          <Icon name="trophy" />
          Classement
        </button>
      </div>
      <p className="pz-sourcil">{strate ? strate.nom : 'Le puits du Sphinx'}</p>
      <h1 tabIndex={-1}>
        {strate && <Carotte profondeur={page.profondeur} decorative />}
        {page.profondeur ? `Palier ${page.profondeur}` : 'La margelle'}
      </h1>
      {/* Sur la margelle, une énigme laissée en route : « Reprendre » prend la place de la consigne, que le Sphinx dit déjà. */}
      {(page.profondeur > 0 || !page.enRoute.length) && (
        <p className="pz-fond">
          {page.profondeur ? (
            <>
              <b>{page.profondeur * METRES_PAR_PALIER} m</b> sous le sable ·{' '}
              {/* Ce qu'il va gagner en descendant, à la place de ses énigmes résolues (l'atelier les compte) : on ne voyait pas
                  venir les récompenses (le 30 novembre 2026). Une ligne de plus faisait défiler le pire cas — la margelle tient
                  à 7 px en 360 × 640 — : le détail, le Sphinx le dit au toucher. */}
              {page.prochain ? (
                <button type="button" className="pz-prochain" disabled={occupe} onClick={onProchain}>
                  {ditLeProchain(page.prochain)}
                </button>
              ) : (
                pluriel(resolues, 'énigme résolue', 'énigmes résolues')
              )}
            </>
          ) : (
            // Le risque se dit avant qu'on choisisse : la chute de chaque corde est écrite dessous.
            'La plus sage descend d’un palier, la plus dure de trois.'
          )}
        </p>
      )}
      {/* Une seule attend : on la rouvre d'ici. Plusieurs : l'atelier les range en tête, chacune avec ses coups. */}
      {seule ? (
        <button type="button" className="pz-reprendre" disabled={occupe} onClick={() => onReprendre(seule.partie)}>
          Reprendre{espacesFines(` : ${seule.titre}`)}
        </button>
      ) : page.enRoute.length > 1 ? (
        <button type="button" className="pz-reprendre" disabled={occupe} onClick={onEnRoute}>
          Reprendre · {page.enRoute.length} énigmes en route
        </button>
      ) : null}
      <div className="pz-margelle">
        {page.cordes.map((c, i) => (
          <button key={c.enigme} type="button" className={enRoute.has(c.enigme) ? 'pz-corde pz-en-route' : 'pz-corde'} disabled={occupe} onClick={() => onCorde(i)}>
            {/* 27 px, trois par case de sa grille de neuf : à 30, ses cases tombaient inégales, et la margelle n'avait pas ces trois pixels. */}
            <Glyphe moule={c.moule} taille={27} />
            {/* Sa sorte — à deviner, à déduire, à manœuvrer —, dite à l'oreille : la margelle n'a pas une ligne de plus
                à l'œil (7 px au pire cas), et le nom de sa catégorie la laisse deviner. */}
            {sorteDuMoule(page, c.moule) && <span className="sr-only">{SORTES_DE_CORDES[sorteDuMoule(page, c.moule)!].nom} : </span>}
            <span className="pz-cat">{enRoute.has(c.enigme) ? 'En route' : nomDuMoule(page, c.moule)}</span>
            <span className="pz-nom">{espacesFines(c.titre)}</span>
            <Points niveau={c.niveau} />
            <span className={`pz-chute pz-chute-${c.chute}`}>↓ {pluriel(c.chute, 'palier')}</span>
          </button>
        ))}
      </div>
      {/* La quatrième corde : une énigme qu'il fabrique, au niveau du palier — son genre est sa surprise. */}
      {page.inventee && (
        <button type="button" className={enRoute.has(page.inventee.enigme) ? 'pz-invente pz-en-route' : 'pz-invente'} disabled={occupe} onClick={onInventee}>
          <span className="pz-infini" aria-hidden="true">
            ∞
          </span>
          <span className="pz-nom">{enRoute.has(page.inventee.enigme) ? 'Celle du Sphinx, en route' : 'Le Sphinx en invente une'}</span>
          <Points niveau={page.inventee.niveau} />
          <span className={`pz-chute pz-chute-${page.inventee.chute}`}>↓ {pluriel(page.inventee.chute, 'palier')}</span>
        </button>
      )}
      <div className="pz-portes">
        <button type="button" className="pz-porte" disabled={occupe} onClick={onAtelier}>
          <Icon name="book" />
          L’atelier · {pluriel(page.atelier.length, 'énigme')}
        </button>
        <button type="button" className="pz-porte" disabled={occupe} onClick={onAutresCordes}>
          D’autres cordes
        </button>
      </div>
      {/* Le nom du premier se lit sur la margelle même, comme son nom au sourcil : à un palier, la ligne de son fond prend
          sa place, et les deux ensemble faisaient défiler le pire cas de 26 px de plus en 360 × 640 (le 29 novembre 2026). */}
      {page.ouvertPar?.nom && !page.profondeur && <p className="pz-descelle">Descellé par {page.ouvertPar.nom}, le premier à tenir ses douze maîtres.</p>}
    </div>
  )
}

/**
 * Ce que l'atelier garde le temps de la page : ses catégories ouvertes et son filtre. L'atelier se démonte à chaque
 * énigme ouverte ; sans cette mémoire, on revenait d'une cruche à un atelier tout replié.
 */
const ATELIER_VU: { ouvertes: Set<string>; aResoudre: boolean; montrees: Map<string, number> } = { ouvertes: new Set(), aResoudre: false, montrees: new Map() }
/** Les énigmes d'une famille, par vingt : une famille de devinettes en compte plus de cent, sept écrans d'un coup. */
const PAR_PAGE_DE_FAMILLE = 20

/**
 * Les catégories posées en tête de l'atelier, sous « En route », hors de leur socle : les devinettes — des centaines,
 * écrites par des humains, les plus abordables du puits. Rangées sous La Lettre, le dernier socle, elles arrivaient après
 * vingt-trois catégories, et Jeanne ne les trouvait pas (la tablée du 30 novembre 2026). Une recherche par titre aurait
 * demandé le clavier, qui cache la moitié de l'écran ; elles sont simplement les premières.
 */
export const EN_TETE_DE_L_ATELIER: readonly string[] = ['devinette']

/**
 * Sous quelle clé l'atelier retient qu'une catégorie est dépliée parmi les inventions : à part de sa ligne du Livre, qui
 * porte la clé du moule — la même catégorie est dans les deux parties, et l'une se dépliait avec l'autre. La page la
 * passe à `ouvrir` au retour d'une énigme inventée.
 */
export const cleDesInventions = (moule: string): string => `inventions/${moule}`
/** Où est une catégorie dans le Livre : le verrou de ses inventions y envoie (`versLeLivre`). */
const idAuLivre = (moule: string): string => `pz-livre-${moule}`

/**
 * L'atelier, en deux parties (le souhait du propriétaire du 5 décembre 2026 : « toutes les énigmes d'origine, non
 * inventées, puis une section d'inventions ») : **Le Livre** — toutes les énigmes écrites, les devinettes en tête
 * (`EN_TETE_DE_L_ATELIER`), puis par socle et par catégorie —, et **Mes inventions**, les catégories où le Sphinx en
 * fabrique sans fin, au niveau qu'on choisit — chacune fermée tant que son Livre n'est pas fini (`invention`). Mêlées sous une même ligne, on ne voyait pas ce qui restait à finir d'un
 * genre, et une énigme écrite ne se distinguait pas de sa sœur inventée. Chaque catégorie repliée sur sa ligne : toutes
 * dépliées, elles faisaient sept écrans à faire défiler en 360 × 640 (la revue du 29 novembre 2026), et le catalogue
 * grandit.
 *
 * Une énigme écrite a trois états, lus de `page.faites` : **trouvée** (son or, ses étoiles), **apprise** — résolue
 * après en avoir vu la solution, `gel` à 0 : elle compte pour finir son genre, sous une marque moins belle —, **à
 * retenter** (ensablée). Jamais faite, elle dit le palier qu'elle vaut (`EnigmeProposee.chute`).
 */
export function Atelier({
  page,
  occupe,
  onEnigme,
  onTirer,
  onReprendre,
  onRetour,
  onFerme,
  ouvrir = [],
}: {
  page: PageDuPuits
  occupe: boolean
  onEnigme: (enigme: string) => void
  onTirer: (moule: string, niveau: Niveau) => void
  /** Un genre encore fermé de « Mes inventions », touché : son nom, pour que le Sphinx dise pourquoi on arrive au Livre. */
  onFerme?: (nom: string) => void
  /** Rouvrir une énigme laissée en route, là où elle en était. */
  onReprendre: (partie: string) => void
  onRetour: () => void
  /** Les catégories à déplier en arrivant : celle de l'énigme qu'on vient de jouer, pour y voir ses étoiles. */
  ouvrir?: readonly string[]
}) {
  const [ouvertes, setOuvertes] = useState(() => {
    for (const cle of ouvrir) ATELIER_VU.ouvertes.add(cle)
    return new Set(ATELIER_VU.ouvertes)
  })
  const [aResoudre, setAResoudre] = useState(ATELIER_VU.aResoudre)
  const [parPage, setParPage] = useState(() => new Map(ATELIER_VU.montrees))
  const montrerPlus = (cle: string) => {
    const suite = new Map(parPage)
    suite.set(cle, (suite.get(cle) ?? PAR_PAGE_DE_FAMILLE) + PAR_PAGE_DE_FAMILLE)
    ATELIER_VU.montrees = suite
    setParPage(suite)
  }
  const basculer = (cle: string) => {
    const suite = new Set(ouvertes)
    if (!suite.delete(cle)) suite.add(cle)
    ATELIER_VU.ouvertes = suite
    setOuvertes(suite)
  }
  const filtrer = (oui: boolean) => {
    ATELIER_VU.aResoudre = oui
    setAResoudre(oui)
  }
  const resolue = (enigme: string) => page.faites[enigme]?.e === 'or'
  const inventeuses = page.moules.filter(m => m.tire).length
  const toutes = page.atelier.length
  const resolues = page.atelier.filter(e => resolue(e.enigme)).length
  const enRoute = new Set(page.enRoute.map(e => e.enigme))
  const ligne = (e: EnigmeProposee) => {
    const faite = page.faites[e.enigme]
    // Apprise : résolue après en avoir vu la solution (`gel` à 0, la langue au chat puis la réponse retapée).
    const etat = !faite ? null : faite.e === 'sable' ? 'sable' : faite.gel === 0 ? 'apprise' : 'or'
    const source = espacesFines(e.source)
    return (
      <li key={e.enigme}>
        <button type="button" className={etat ? `pz-ligne pz-ligne-${etat}` : 'pz-ligne'} disabled={occupe} onClick={() => onEnigme(e.enigme)}>
          <Glyphe moule={e.moule} taille={22} />
          <span>
            <span className="pz-nom">{espacesFines(e.titre)}</span>
            <span className="pz-detail">
              {enRoute.has(e.enigme) ? 'En route · tes coups t’attendent' : etat === 'sable' ? `À retenter · ${source}` : etat === 'apprise' ? `Apprise · ${source}` : source}
            </span>
          </span>
          {faite?.e === 'or' ? (
            <EtoilesDuPuits n={faite.etoiles} />
          ) : (
            <span className="pz-vaut">
              <Points niveau={e.niveau} />
              {/* Jamais faite : le palier qu'elle vaut, la première fois qu'on la trouve. Ensablée, elle ne le vaut plus. */}
              {!faite && e.chute > 0 && <span className="pz-palier">↓ {pluriel(e.chute, 'palier')}</span>}
            </span>
          )}
        </button>
      </li>
    )
  }
  /** Une catégorie du Livre, repliée sur sa ligne : ses énigmes écrites, ou ses familles. */
  const categorie = (m: PageDuPuits['moules'][number]) => {
    const ecrites = page.atelier.filter(e => e.moule === m.cle)
    const faites = ecrites.filter(e => resolue(e.enigme)).length
    const montrees = aResoudre ? ecrites.filter(e => !resolue(e.enigme)) : ecrites
    const ouverte = ouvertes.has(m.cle)
    const finie = faites === ecrites.length
    // Aucune énigme écrite — le Sphinx les invente toutes : elle n'est pas du Livre.
    if (!ecrites.length) return null
    return (
      <li key={m.cle} id={idAuLivre(m.cle)}>
        <button type="button" className={finie ? 'pz-ligne pz-categorie pz-ligne-or' : 'pz-ligne pz-categorie'} aria-expanded={ouverte} onClick={() => basculer(m.cle)}>
          <Glyphe moule={m.cle} taille={22} />
          <span>
            <span className="pz-nom">{espacesFines(m.nom)}</span>
            <span className="pz-detail">
              {faites} sur {pluriel(ecrites.length, 'résolue', 'résolues')}
            </span>
          </span>
          <Icon name="chevron-down" className={ouverte ? 'pz-chevron pz-ouvert' : 'pz-chevron'} />
        </button>
        {ouverte && (
          <ul className="pz-liste pz-sous-liste">
            {/* Une catégorie à familles (les devinettes, des centaines) les range à leur tour, repliées : une seule
                liste en ferait des dizaines d'écrans. */}
            {m.familles
              ? m.familles.map(fa => {
                  const siennes = ecrites.filter(e => e.famille === fa.cle)
                  if (!siennes.length) return null
                  const cle = `${m.cle}/${fa.cle}`
                  const dedans = ouvertes.has(cle)
                  const resolues = siennes.filter(e => resolue(e.enigme)).length
                  const vues = aResoudre ? siennes.filter(e => !resolue(e.enigme)) : siennes
                  const combien = parPage.get(cle) ?? PAR_PAGE_DE_FAMILLE
                  return (
                    <li key={fa.cle}>
                      <button type="button" className={resolues === siennes.length ? 'pz-ligne pz-famille pz-ligne-or' : 'pz-ligne pz-famille'} aria-expanded={dedans} onClick={() => basculer(cle)}>
                        <span>
                          <span className="pz-nom">{espacesFines(fa.nom)}</span>
                          <span className="pz-detail">
                            {resolues} sur {pluriel(siennes.length, 'résolue', 'résolues')} · {espacesFines(fa.dit)}
                          </span>
                        </span>
                        <Icon name="chevron-down" className={dedans ? 'pz-chevron pz-ouvert' : 'pz-chevron'} />
                      </button>
                      {dedans && (
                        <ul className="pz-liste pz-sous-liste">
                          {vues.slice(0, combien).map(ligne)}
                          {vues.length > combien && (
                            <li>
                              <button type="button" className="pz-lien pz-suite" onClick={() => montrerPlus(cle)}>
                                Voir les {Math.min(PAR_PAGE_DE_FAMILLE, vues.length - combien)} suivantes ({vues.length - combien} encore)
                              </button>
                            </li>
                          )}
                          {aResoudre && !vues.length && <li className="pz-vide">Toutes résolues.</li>}
                        </ul>
                      )}
                    </li>
                  )
                })
              : montrees.map(ligne)}
            {aResoudre && !montrees.length && <li className="pz-vide">Toutes résolues.</li>}
          </ul>
        )}
      </li>
    )
  }
  /**
   * Vers la ligne d'un genre au Livre, dépliée : c'est là que le verrou de ses inventions s'ouvre. Après le rendu — la
   * catégorie vient de se déplier —, et le focus avec : au clavier ou au lecteur d'écran, on arrive où l'on a été envoyé.
   */
  const versLeLivre = (moule: string) => {
    if (!ouvertes.has(moule)) basculer(moule)
    requestAnimationFrame(() => {
      const ligne = document.getElementById(idAuLivre(moule))
      ligne?.scrollIntoView({ block: 'start' })
      ligne?.querySelector('button')?.focus({ preventScroll: true })
    })
  }
  /**
   * Une catégorie parmi les inventions, repliée sur sa ligne : dépliée, le niveau de celle qu'il fabrique. **Verrouillée
   * tant que son Livre n'est pas fini** (`genreFini`, le 5 décembre 2026 : « que d'abord les gens finissent toutes les
   * énigmes dans l'original avant de pouvoir inventer ») — visible, avec ce qu'il lui reste à finir, et son toucher mène
   * à ses énigmes du Livre. Le serveur tient le même verrou (`PuitsStore.commencer`).
   */
  const invention = (m: PageDuPuits['moules'][number]) => {
    const cle = cleDesInventions(m.cle)
    const ouverte = ouvertes.has(cle)
    const ecrites = page.atelier.filter(e => e.moule === m.cle)
    if (!genreFini(ecrites.map(e => e.enigme), page.faites)) {
      const finies = ecrites.filter(e => resolue(e.enigme)).length
      return (
        <li key={m.cle}>
          <button
            type="button"
            className="pz-ligne pz-categorie pz-ligne-fermee"
            onClick={() => {
              versLeLivre(m.cle)
              onFerme?.(m.nom)
            }}
          >
            <Glyphe moule={m.cle} taille={22} />
            <span>
              <span className="pz-nom">{espacesFines(m.nom)}</span>
              <span className="pz-detail">
                {finies} sur {ecrites.length} au Livre · à finir d’abord
              </span>
            </span>
            <Icon name="lock" className="pz-verrou" />
          </button>
        </li>
      )
    }
    return (
      <li key={m.cle}>
        <button type="button" className="pz-ligne pz-categorie" aria-expanded={ouverte} onClick={() => basculer(cle)}>
          <Glyphe moule={m.cle} taille={22} />
          <span>
            <span className="pz-nom">{espacesFines(m.nom)}</span>
            {/* Son socle : ce qu'on y fait, et la piste de trophées qu'une invention résolue fait avancer. */}
            <span className="pz-detail">{SOCLES[m.socle].nom} · sans fin</span>
          </span>
          <Icon name="chevron-down" className={ouverte ? 'pz-chevron pz-ouvert' : 'pz-chevron'} />
        </button>
        {ouverte && (
          <ul className="pz-liste pz-sous-liste">
            <li className="pz-inventer">
              <span>Je t’en invente une, de niveau :</span>
              <div className="pz-niveaux" role="group" aria-label={`M’en inventer une : ${m.nom}`}>
                {NIVEAUX.map(n => (
                  <button key={n} type="button" className="pz-niveau" aria-label={`Niveau ${n} sur 5`} disabled={occupe} onClick={() => onTirer(m.cle, n)}>
                    <Points niveau={n} />
                  </button>
                ))}
              </div>
            </li>
          </ul>
        )}
      </li>
    )
  }
  const enTete = page.moules.filter(m => EN_TETE_DE_L_ATELIER.includes(m.cle) && page.atelier.some(e => e.moule === m.cle))
  // Dans l'ordre des socles, comme le Livre : on y retrouve une catégorie à la même hauteur.
  const inventees = ORDRE_DES_SOCLES.flatMap(cle => page.moules.filter(m => m.tire && m.socle === cle))
  return (
    <div className="pz-atelier pz-vue">
      <div className="pz-atelier-tete">
        <button type="button" className="pz-retour" aria-label="Revenir au puits" disabled={occupe} onClick={onRetour}>
          <Icon name="arrow-left" />
        </button>
        <div>
          <h1 tabIndex={-1}>L’atelier</h1>
          <p className="pz-fond">
            <b>{resolues}</b> sur {pluriel(toutes, 'énigme écrite', 'énigmes écrites')}
            {inventeuses > 0 && `, et ${pluriel(inventeuses, 'catégorie', 'catégories')} où j’en invente sans fin`}.
          </p>
        </div>
      </div>
      <div className="pz-filtre" role="group" aria-label="Quelles énigmes montrer ?">
        <button type="button" aria-pressed={!aResoudre} onClick={() => filtrer(false)}>
          Toutes
        </button>
        <button type="button" aria-pressed={aResoudre} onClick={() => filtrer(true)}>
          À résoudre
        </button>
      </div>
      {/* En tête, ce qu'il a laissé en route — les énigmes tirées aussi, que l'atelier ne range nulle part ailleurs. */}
      {page.enRoute.length > 0 && (
        <section>
          <div className="pz-socle">
            <h2 className="pz-sourcil">En route</h2>
            <span>Chacune a gardé tes coups.</span>
          </div>
          <ul className="pz-liste">
            {page.enRoute.map(e => (
              <li key={e.partie}>
                <button type="button" className="pz-ligne pz-en-route" disabled={occupe} onClick={() => onReprendre(e.partie)}>
                  <Glyphe moule={e.moule} taille={22} />
                  <span>
                    <span className="pz-nom">{espacesFines(e.titre)}</span>
                    <span className="pz-detail">
                      {nomDuMoule(page, e.moule)} · {e.gestes ? pluriel(e.gestes, 'coup joué', 'coups joués') : 'pas encore commencée'}
                      {e.origine === 'puits' && ' · une corde du puits'}
                    </span>
                  </span>
                  <Points niveau={e.niveau} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {/* Le Livre : les énigmes écrites, et elles seules. Chacune vaut un palier, une fois. */}
      <section>
        <div className="pz-partie">
          <h2>Le Livre</h2>
          <p>Mes énigmes écrites. La première fois que tu en trouves une, tu descends d’un palier.</p>
        </div>
        {/* Les devinettes d'abord, hors de leur socle (`EN_TETE_DE_L_ATELIER`). */}
        {enTete.length > 0 && (
          <>
            <div className="pz-socle">
              <h3 className="pz-sourcil">À deviner</h3>
              <span>Écrites par des humains, depuis l’Antiquité.</span>
            </div>
            <ul className="pz-liste">{enTete.map(categorie)}</ul>
          </>
        )}
        {ORDRE_DES_SOCLES.map(cle => {
          const moules = page.moules.filter(m => m.socle === cle && !EN_TETE_DE_L_ATELIER.includes(m.cle) && page.atelier.some(e => e.moule === m.cle))
          if (!moules.length) return null
          return (
            <div key={cle}>
              <div className="pz-socle">
                <h3 className="pz-sourcil">{SOCLES[cle].nom}</h3>
                <span>{SOCLES[cle].dit}</span>
              </div>
              <ul className="pz-liste">{moules.map(categorie)}</ul>
            </div>
          )
        })}
      </section>
      {/* Puis ce qu'il invente : à part, sans fin, et sans palier ici — elles font descendre prises en corde. Un genre
          n'y invente qu'une fois son Livre fini (`genreFini`) : la règle se dit en tête, chaque ligne dit où elle en est. */}
      {inventees.length > 0 && (
        <section>
          <div className="pz-partie">
            <h2>Mes inventions</h2>
            <p>Finis un genre au Livre : je t’en fabrique alors sans fin, au niveau que tu choisis. Ici, elles ne font pas descendre.</p>
          </div>
          <ul className="pz-liste">{inventees.map(invention)}</ul>
        </section>
      )}
    </div>
  )
}
