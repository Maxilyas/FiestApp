import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Avatar } from './Avatar'
import { Icon } from './Icon'
import { Gemmes } from './Gemmes'
import { AGagner, EnteteDeLaPiece, PiedDeLaPiece, VersLaBoutique, ceQueDitLaVignette, classesDeLaVignette } from './LigneDeCollection'
import { PremierHautFait } from './Trophees'
import { gemmeDAvatar } from '../gemmes'
import { AVATARS, COLLECTION, COLLECTION_HAUTE } from '../../../shared/avatars'
import { AUCUNE_BORDURE, LIGUES, NOM_DE_LA_BORDURE, bordurePortee, ligueParCle, type BordureDeLigue, type ChoixDeBordure } from '../../../shared/duels'
import { hautFait, hautsFaitsGagnes } from '../../../shared/hautsfaits'
import { recompensesDe } from '../../../shared/proches'
import { legendaire } from '../../../shared/legendaires'
import { divin } from '../../../shared/divins'
import {
  NOM_COURT_DE_RARETE_D_AVATAR,
  NOM_DE_RARETE_D_AVATAR,
  avatarDeLAlbum,
  avatarsALui,
  compteDeLAlbum,
  sesPagesDeLAlbum,
  type RareteDAvatar,
} from '../../../shared/album'
import { brancheDe, deLaBranche, portrait as portraitDe, type CleDeBranche } from '../../../shared/branches'
import { compagnonDe, formeDeCompagnon, nomDeLaForme } from '../../../shared/compagnons'
import { FONDS, FONDS_EN_BOUTIQUE, fondsMontres } from '../../../shared/fonds'
import { AUCUNE_GERBE, GERBES, gerbesMontrees } from '../../../shared/gerbes'
import { avatarMontre, avatarsNeufs, avecLEssai, bordureNeuve, calquesDe, calquesNeufs, cibleDeLEclat, type CalqueDeLAvatar, type Essai } from '../../../shared/loge'
import { ongletVise } from './Onglets'
import { sonAvatar } from '../../../shared/sonAvatar'
import { GerbeDeJuste } from './Gerbe'
import { brancheDuMaitre, cleDeMaitre, maitresDe, nomDuTitre } from '../../../shared/sentiers'
import { moisDuChampion } from '../../../shared/jour'
import { nomDuTitreDuDefi } from '../../../shared/cabinet/sceaux'
import { FINITIONS, NOM_FINITION, brilleChez, clesQuiBrillent, eclatChez, finitionSur, meilleureFinition, type FinitionChoisie, type PublicProfileDetail } from '../../../shared/profil'
import { NOM_DE_LA_MATIERE, enMatiere, matieresATailler, matieresOuvertes, peutSeTailler, type EclatPorte, type Matiere, type MatiereTaillee } from '../../../shared/matieres'
import type { PropsDUnePiece } from './choix'
import { MOTIFS, motif as leMotif } from '../../../shared/motifs'

// Les pièces de la loge (« M'habiller », au profil), chacune dans son
// panneau : son avatar — rangé par rareté, comme l'album de « Ma
// collection » — et sa finition, sa bordure, son titre, son fond, sa gerbe ;
// sa vitrine vit dans `Trophees`, ses thèmes dans `Boutique`.
//
// Un seul geste partout : toucher une pièce l'essaie — la carte de la loge
// la montre, rien n'est enregistré —, et « Porter », dans la barre de la
// loge, enregistre l'essai. Chaque grille dit ce qu'il porte (« porté ») et
// ce qu'il essaie (« à l'essai »). La loge ne montre que ce qu'il a : ce qui
// reste se compte, et un lien mène à « Ma collection », qui dit d'où vient
// chaque chose et comment la gagner (le souhait du propriétaire du 13
// octobre 2026 : des finitions et des bordures qu'il n'avait pas s'y
// mêlaient aux siennes).

/**
 * Les pages de la grille des avatars, celles de l'album de « Ma collection »
 * (le 13 octobre 2026 : la loge les rangeait en familles — légendaires,
 * portraits, compagnons, emojis — quand l'album les rangeait en raretés, et
 * l'on ne se retrouvait pas d'un écran à l'autre) : les emojis de
 * l'inscription d'abord, offerts à tous comme le Velours, puis chaque rareté
 * où il a quelque chose.
 */
export type PageDeLaLoge = 'offert' | RareteDAvatar

export interface PageDAvatars {
  page: PageDeLaLoge
  /** Ce qu'il a sur la page : les emojis de l'inscription, ou ses avatars de l'album, dans son ordre. */
  cles: readonly string[]
  /** Ce qui reste à gagner sur la même page de l'album — pour les offerts, dans tout l'album. */
  reste: number
}

/** Le nom entier d'une page : sous ses gemmes, à l'oreille. */
export const NOM_DE_LA_PAGE: Readonly<Record<PageDeLaLoge, string>> = { offert: 'Offerts à tous', ...NOM_DE_RARETE_D_AVATAR }

/** Ses pages, dans l'ordre des gemmes de l'album : celles où il n'a rien ne se montrent pas. */
export function pagesDeLaLoge(profil: PublicProfileDetail): PageDAvatars[] {
  const album = compteDeLAlbum(profil)
  return [
    { page: 'offert', cles: AVATARS, reste: album.total - album.acquis },
    ...sesPagesDeLAlbum(profil).map(p => ({ page: p.rarete, cles: p.avatars.map(a => a.cle), reste: p.reste })),
  ]
}

/**
 * La page où la grille s'ouvre : celle de l'avatar qu'il porte — on vient
 * souvent pour en changer, et ce qu'on quitte est juste à côté.
 */
export function pageDuPorte(profil: PublicProfileDetail): PageDeLaLoge {
  const a = avatarDeLAlbum(profil.legendaire) ?? avatarDeLAlbum(profil.avatar)
  return a && avatarsALui(profil).has(a.cle) ? a.rarete : 'offert'
}

/** Ce qui reste d'une page, au singulier et au pluriel : « 12 avatars rares à gagner : où ? ». */
const QUI_RESTE: Readonly<Record<Exclude<PageDeLaLoge, 'divin'>, readonly [string, string]>> = {
  offert: ['avatar', 'avatars'],
  commune: ['avatar commun', 'avatars communs'],
  peucommune: ['avatar peu commun', 'avatars peu communs'],
  rare: ['avatar rare', 'avatars rares'],
  epique: ['avatar épique', 'avatars épiques'],
  legendaire: ['avatar légendaire', 'avatars légendaires'],
}

/** Ce qu'une case de la grille dit d'elle : montrée par la carte, portée, nouvelle. */
interface EtatDUneCase {
  montre: boolean
  porte: boolean
  neuve?: boolean
}

/**
 * Ses classes, celles de la maquette : `selected`, ce que la carte montre —
 * lui seul bouge (`styles.css`) ; `essaye`, à l'essai, son halo d'or ;
 * `porte`, ce qu'il porte, sa coche — montré ou non.
 */
function classesDUnAvatar({ montre, porte, neuve }: EtatDUneCase): string {
  return (montre ? ' selected' : '') + (montre && !porte ? ' essaye' : '') + (porte ? ' porte' : '') + (neuve ? ' neuve' : '')
}

/**
 * Ce qu'une case dit à l'oreille après son nom : portée, quand la carte en
 * montre une autre — montrée, `aria-pressed` le dit déjà, et « portée,
 * activé » le disait deux fois —, et nouvelle.
 */
function ceQueDitLaCase({ montre, porte, neuve }: EtatDUneCase, portee = 'porté', nouvelle = 'nouveau'): string {
  return (porte && !montre ? `, ${portee}` : '') + (neuve ? `, ${nouvelle}` : '')
}

/**
 * Ses avatars, dans la loge : les gemmes de l'album de « Ma collection » —
 * les offerts, puis chaque rareté où il a quelque chose, chacune son compte
 * —, puis la grille de ce qu'il a sur la page choisie. Un toucher essaie,
 * rien d'autre : la carte collée en tête le montre, la case a son halo d'or,
 * celle qu'il porte garde sa coche, et « Porter », dans la barre de la loge,
 * le garde. Ce qui reste se compte sous la grille, et mène à sa page de
 * l'album. Quatre familles en pastilles — légendaires, portraits,
 * compagnons, emojis —, des cadenas au bout de chaque rangée, l'avaient
 * précédée (la maquette 1 du 12 octobre 2026).
 */
export function MesAvatars(props: PropsDUnePiece) {
  const { profil, neufs } = props
  const pages = pagesDeLaLoge(profil)
  const [choisie, setChoisie] = useState<PageDeLaLoge>(() => pageDuPorte(profil))
  // Une page qu'il n'a plus (un profil relu) : la première, les offerts.
  const page = pages.find(p => p.page === choisie) ?? pages[0]
  // Une page qui garde un avatar neuf a le point rouge sur sa gemme, tant
  // qu'on n'y est pas — là, ses cases le disent. La pastille s'arrêtait à la
  // pièce, et la grille, ouverte sur la page de ce qu'il porte, ne disait pas
  // où chercher (le retour du propriétaire du 15 octobre 2026 : « plus de
  // pastille à suivre »). Quittée, la page le reprend : ses cases restent
  // marquées le temps de la visite, le chemin jusqu'à elles aussi.
  const estNeuf = avatarsNeufs(neufs)
  // Un Éclat tombé sur un avatar qui avait déjà éclaté attend ici d'être dépensé : un autre avatar à lui éclate, pour toujours.
  const reserve = profil.eclatsEnReserve ?? 0
  const [choisit, setChoisit] = useState(false)
  // L'avatar qu'il regarde avant de le faire éclater : d'origine et éclaté, côte à côte (le souhait du
  // propriétaire du 31 octobre 2026 : « une visualisation des avatars […] pour savoir comment l'éclat va être »).
  // Une confirmation à l'aveugle demandait de dépenser pour toujours sans avoir rien vu.
  const [regarde, setRegarde] = useState<AvatarRegarde | null>(null)
  useEffect(() => {
    if (reserve === 0) setChoisit(false)
  }, [reserve])
  useEffect(() => {
    if (!choisit) setRegarde(null)
  }, [choisit])
  return (
    <section className="loge-avatars">
      {reserve > 0 && props.eclater && (
        <div className="loge-reserve" role="group" aria-label="Éclat en réserve">
          <span className="loge-reserve-texte">
            <b>{reserve === 1 ? '✨ Un Éclat en réserve' : `✨ ${reserve} Éclats en réserve`}</b>
            <span className="muted small">
              {choisit
                ? 'Chacun se montre éclaté — un avatar déjà éclaté, dans sa matière à tailler : touche celui que tu veux voir en grand.'
                : 'Choisis l’avatar qui éclate — ou, déjà éclaté, la matière qu’il prend : pour toujours.'}
            </span>
          </span>
          {/* Un nom fixe, l'état par aria-pressed : « Annuler » à la place de « Choisir » se lisait comme un autre bouton. */}
          <button type="button" className="btn btn-primary" aria-pressed={choisit} onClick={() => setChoisit(c => !c)}>
            Choisir un avatar
          </button>
        </div>
      )}
      {/* Une seule page — un nouveau venu, ses emojis offerts — : pas de gemme. « Offerts 24 », seule au milieu de sa
          rangée, ne choisissait rien et prenait 62 px au-dessus de sa grille (le 26 novembre 2026). */}
      {pages.length > 1 && <Gemmes
        gemmes={pages.map(p => ({
          id: p.page,
          court: p.page === 'offert' ? 'Offerts' : NOM_COURT_DE_RARETE_D_AVATAR[p.page],
          label: `${NOM_DE_LA_PAGE[p.page]}, ${p.cles.length} à toi`,
          compte: String(p.cles.length),
          style: gemmeDAvatar(p.page),
          divin: p.page === 'divin',
          neuve: p.page !== page.page && p.cles.some(estNeuf),
        }))}
        choisie={page.page}
        onChoisir={setChoisie}
        label="Mes avatars, par rareté"
        idDe={p => `loge-gemme-${p}`}
        panneau="loge-page-avatars"
        className="gemmes-loge"
      />}
      <div
        className="loge-page-avatars"
        {...(pages.length > 1 ? { role: 'tabpanel', id: 'loge-page-avatars', 'aria-labelledby': `loge-gemme-${page.page}` } : { role: 'group', 'aria-label': NOM_DE_LA_PAGE[page.page] })}
      >
        {choisit && regarde && regarde.restantes && (
          <ApercuDeLaMatiere regarde={{ ...regarde, restantes: regarde.restantes }} tailler={props.tailler} onAutre={() => setRegarde(null)} onTaille={() => setChoisit(false)} />
        )}
        {choisit && regarde && !regarde.restantes && (
          <ApercuDeLEclat
            regarde={regarde}
            eclater={props.eclater}
            onAutre={() => setRegarde(null)}
            onEclate={() => setChoisit(false)}
          />
        )}
        <PageDAvatars {...props} page={page} aEclater={choisit} regarde={regarde?.cle ?? null} onRegarder={setRegarde} />
      </div>
    </section>
  )
}

/** Un avatar regardé avant l'Éclat : sa clé, son nom, et son dessin d'origine, éclaté ou dans une matière. */
export interface AvatarRegarde {
  cle: string
  nom: string
  dessin: (eclat: boolean | Matiere) => ReactNode
  /** Déjà éclaté : les matières qu'un Éclat peut encore y tailler (`shared/matieres.ts`) ; absent, il éclate. */
  restantes?: MatiereTaillee[]
}

/**
 * L'avatar d'aujourd'hui et sa version éclatée, côte à côte et en grand,
 * puis « Faire éclater » : la dépense, définitive, se fait à vue.
 */
function ApercuDeLEclat({
  regarde,
  eclater,
  onAutre,
  onEclate,
}: {
  regarde: AvatarRegarde
  eclater?: (cle: string) => Promise<boolean>
  onAutre: () => void
  onEclate: () => void
}) {
  // Touché au bas de la grille, l'aperçu s'ouvre au-dessus d'elle : la page le ramène sous les yeux.
  const apercu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    apercu.current?.scrollIntoView?.({ block: 'nearest' })
  }, [regarde.cle])
  const [enRoute, setEnRoute] = useState(false)
  const faireEclater = async () => {
    if (enRoute) return
    setEnRoute(true)
    try {
      if (await eclater?.(regarde.cle)) onEclate()
    } finally {
      setEnRoute(false)
    }
  }
  return (
    <div ref={apercu} className="loge-apercu-eclat" role="group" aria-label={`${regarde.nom}, avant et après l’Éclat`}>
      <div className="loge-apercu-paire">
        <figure className="loge-apercu-cote">
          <span className="loge-apercu-avatar">{regarde.dessin(false)}</span>
          <figcaption className="muted small">Aujourd’hui</figcaption>
        </figure>
        <span className="loge-apercu-fleche" aria-hidden="true">
          →
        </span>
        <figure className="loge-apercu-cote">
          <span className="loge-apercu-avatar">{regarde.dessin(true)}</span>
          <figcaption className="small">
            <b>Éclaté</b>
          </figcaption>
        </figure>
      </div>
      <p className="muted small" role="status">{`${regarde.nom === regarde.cle ? 'Cet avatar' : regarde.nom} change de couleurs, pour toujours : ton Éclat en réserve y passe.`}</p>
      <div className="loge-apercu-gestes">
        <button type="button" className="btn btn-primary" aria-disabled={enRoute || undefined} onClick={() => void faireEclater()}>
          Faire éclater
        </button>
        <button type="button" className="btn btn-ghost" onClick={onAutre}>
          En regarder un autre
        </button>
      </div>
    </div>
  )
}

/**
 * Un avatar déjà éclaté, et les matières qu'un Éclat peut encore y tailler
 * (`shared/matieres.ts`), chacune dessinée en grand — puis « Tailler en
 * jade » : la dépense, définitive, se fait à vue, comme celle de l'Éclat. La
 * dernière ouvre l'Opale : elle le dit.
 */
function ApercuDeLaMatiere({
  regarde,
  tailler,
  onAutre,
  onTaille,
}: {
  regarde: AvatarRegarde & { restantes: MatiereTaillee[] }
  tailler?: (cle: string, matiere: MatiereTaillee) => Promise<boolean>
  onAutre: () => void
  onTaille: () => void
}) {
  const apercu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    apercu.current?.scrollIntoView?.({ block: 'nearest' })
  }, [regarde.cle])
  const [choisie, setChoisie] = useState<MatiereTaillee>(regarde.restantes[0])
  // Un autre avatar regardé : sa première matière à tailler.
  useEffect(() => {
    setChoisie(regarde.restantes[0])
  }, [regarde.cle])
  const [enRoute, setEnRoute] = useState(false)
  const faireTailler = async () => {
    if (enRoute || !regarde.restantes.includes(choisie)) return
    setEnRoute(true)
    try {
      if (await tailler?.(regarde.cle, choisie)) onTaille()
    } finally {
      setEnRoute(false)
    }
  }
  const qui = regarde.nom === regarde.cle ? 'Cet avatar' : regarde.nom
  const derniere = regarde.restantes.length === 1
  return (
    <div ref={apercu} className="loge-apercu-eclat loge-apercu-matiere" role="group" aria-label={`${regarde.nom}, ses matières à tailler`}>
      <div className="loge-matieres" role="group" aria-label="La matière à tailler">
        {regarde.restantes.map(m => (
          <button key={m} type="button" className="loge-matiere-choix" aria-pressed={choisie === m} onClick={() => setChoisie(m)}>
            <span className="loge-apercu-avatar">{regarde.dessin(m)}</span>
            <span className="small">{NOM_DE_LA_MATIERE[m]}</span>
          </button>
        ))}
      </div>
      <p className="muted small" role="status">
        {`${qui}, taillé ${enMatiere(choisie)}, pour toujours : ton Éclat en réserve y passe.${derniere ? ' C’est la dernière : avec elle, l’Opale s’ouvre.' : ''}`}
      </p>
      <div className="loge-apercu-gestes">
        <button type="button" className="btn btn-primary" aria-disabled={enRoute || undefined} onClick={() => void faireTailler()}>
          {`Tailler ${enMatiere(choisie)}`}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onAutre}>
          En regarder un autre
        </button>
      </div>
    </div>
  )
}

/**
 * La grille d'une page, sans état : ses cases — chacune essaie son avatar —,
 * puis ce qui reste sur la même page de l'album, compté, et son chemin.
 * Chaque case est dessinée par `Avatar`, qui fait venir son dessin : un
 * portrait, un légendaire, un compagnon ou un Divin, sans l'emoji dessous en
 * attendant.
 */
export function PageDAvatars({
  profil,
  essai,
  essayer,
  neufs,
  page,
  aEclater = false,
  regarde = null,
  onRegarder,
}: PropsDUnePiece & {
  page: PageDAvatars
  /** Il dépense un Éclat en réserve : un toucher montre l'avatar éclaté, au lieu de l'essayer. */
  aEclater?: boolean
  /** L'avatar qu'il regarde éclaté (`ApercuDeLEclat`, tenu par `MesAvatars`). */
  regarde?: string | null
  onRegarder?: (r: AvatarRegarde) => void
}) {
  // Ce que la carte montre — l'avatar essayé, sinon celui qu'il porte — et
  // la version de chaque Éclat qu'elle montrerait.
  const montre = avatarMontre(profil, essai)
  const tenue = avecLEssai(profil, essai)
  const brille = (cle: string) => brilleChez(tenue, cle)
  // Ce que la case dessine : sa version rare, ou la matière qu'il en porte (`shared/matieres.ts`).
  const version = (cle: string) => eclatChez(tenue, cle)
  // Déjà éclaté, un avatar prend encore les matières qui lui manquent — ni un compagnon, ni un Divin.
  const aTailler = (cle: string): MatiereTaillee[] | null =>
    profil.eclats.includes(cle) && peutSeTailler(cle) ? matieresATailler(profil.matieres?.[cle] ?? []) : null
  // Neuve : arrivée depuis son dernier passage, ou qui vient d'éclater.
  const estNeuf = avatarsNeufs(neufs)
  const dessine = (cle: string): EtatDUneCase => ({ montre: montre.legendaire === cle, porte: profil.legendaire === cle, neuve: estNeuf(cle) })
  const emoji = (e: string): EtatDUneCase => ({
    montre: !montre.legendaire && montre.avatar === e,
    porte: !profil.legendaire && profil.avatar === e,
    neuve: estNeuf(e),
  })
  // Un Éclat en réserve se dépense sur un avatar à lui qui n'a pas éclaté (qu'il brille ou soit éteint) ; un Divin n'éclate jamais.
  const eclatable = (cle: string) => !divin(cle) && clesQuiBrillent(profil.eclats, cle).length === 0
  const laCase = (cle: string, etat: EtatDUneCase, label: string, piece: Essai, dessin: (eclat: boolean | Matiere) => ReactNode, anneau = '', nom = cle) => {
    // Le choix de l'Éclat est un autre mode de la grille : chaque case qui
    // peut éclater se montre déjà éclatée, et la toucher l'ouvre en grand,
    // avant et après ; les autres s'éteignent. Rien ne s'essaie.
    if (aEclater) {
      const peut = eclatable(cle)
      // Déjà éclaté, il se taille dans une matière qui lui manque ; ses quatre taillées, il ne prend plus rien.
      const restantes = peut ? null : aTailler(cle)
      const taillable = !!restantes && restantes.length > 0
      const vise = peut || taillable
      // Ce que la case est, pas un état qui bascule : elle peut éclater ou non, pour toute la visite.
      const dit = `${label}, ${peut ? 'montré éclaté' : taillable ? 'à tailler dans une matière' : restantes ? 'ne peut plus rien prendre' : 'ne peut pas éclater'}`
      return (
        <button
          key={cle}
          type="button"
          className={'loge-case case-avatar' + anneau + (peut ? ' eclatable' : taillable ? ' taillable' : ' hors-eclat') + (regarde === cle ? ' selected' : '')}
          aria-disabled={vise ? undefined : true}
          aria-pressed={vise ? regarde === cle : undefined}
          aria-label={dit}
          onClick={() => {
            if (peut) onRegarder?.({ cle, nom, dessin })
            else if (taillable) onRegarder?.({ cle, nom, dessin, restantes })
          }}
        >
          {dessin(peut || version(cle))}
        </button>
      )
    }
    return (
      <button
        key={cle}
        type="button"
        className={'loge-case case-avatar' + anneau + classesDUnAvatar(etat)}
        aria-pressed={etat.montre}
        aria-label={label + ceQueDitLaCase(etat)}
        onClick={() => essayer(piece)}
      >
        {dessin(version(cle))}
      </button>
    )
  }
  // Un médaillon dans sa case, sans finition ni emoji dessous : la finition se voit sur la carte.
  const medaillon = (cle: string) => (eclat: boolean | Matiere) => <Avatar avatar="" legendaire={cle} eclat={eclat} />
  const unEmoji = (cle: string) => (eclat: boolean | Matiere) => <Avatar avatar={cle} eclat={eclat} />
  const eclate = (cle: string) => (brille(cle) ? ', éclaté' : '')
  /** La case d'un avatar : son dessin, ce qu'elle dit à l'oreille, son anneau, ce qu'elle essaie. */
  const uneCase = (cle: string) => {
    if (page.page === 'offert') return laCase(cle, emoji(cle), `Avatar ${cle}${eclate(cle)}`, { avatar: cle }, unEmoji(cle))
    const c = COLLECTION.find(x => x.emoji === cle)
    if (c) {
      const anneau = c.niveau < COLLECTION_HAUTE ? ' anneau-collection' : ' anneau-collection-haut'
      return laCase(cle, emoji(cle), `Avatar ${cle}, de collection · niveau ${c.niveau}${eclate(cle)}`, { avatar: cle }, unEmoji(cle), anneau)
    }
    const l = legendaire(cle)
    if (l) return laCase(cle, dessine(cle), `${l.nom}, légendaire${eclate(cle)}`, { legendaire: cle }, medaillon(cle), ' anneau-legendaire', l.nom)
    const d = divin(cle)
    // Un Divin n'éclate jamais : son dessin reste le sien.
    if (d) return laCase(cle, dessine(cle), `${d.nom}, Divin`, { legendaire: cle }, () => medaillon(cle)(false), ' anneau-divin')
    const p = portraitDe(cle)
    if (p) return laCase(cle, dessine(cle), `${p.nom}, portrait ${deLaBranche(brancheDe(p))}${eclate(cle)}`, { legendaire: cle }, medaillon(cle), '', p.nom)
    // Une forme de compagnon : une forme d'avant se porte aussi, et sa métamorphose.
    const f = formeDeCompagnon(cle)
    if (f) return laCase(cle, dessine(cle), `${f.nom}, ${compagnonDe(f).nom}, ${nomDeLaForme(f).toLowerCase()}${eclate(cle)}`, { legendaire: cle }, medaillon(cle), '', compagnonDe(f).nom)
    return null
  }
  return (
    <>
      <div className={'loge-grille grille-unique' + (page.page === 'offert' ? ' loge-grille-emojis' : '')} role="group" aria-label={NOM_DE_LA_PAGE[page.page]}>
        {page.cles.map(uneCase)}
      </div>
      {/* Les Divins ne disent pas comment : rien à compter, nulle part où aller (invariant 21). */}
      {page.page !== 'divin' && (
        <AGagner
          n={page.reste}
          un={QUI_RESTE[page.page][0]}
          plusieurs={QUI_RESTE[page.page][1]}
          href={page.page === 'offert' ? '#collection-avatars' : `#collection-avatars-${page.page}`}
        />
      )}
    </>
  )
}

/**
 * « +3 », au bout de la rangée des ligues : ce qui reste se compte sans se
 * montrer — des bordures éteintes, au bout de la rangée, se prenaient pour des
 * siennes (le 13 octobre 2026). Il mène à leur ligne de « Ma collection », qui
 * dit la ligue de chacune.
 */
function PastilleAGagner({ n, nom, href }: { n: number; nom: string; href: string }) {
  if (n <= 0) return null
  return (
    <a className="finition-choix pastille-a-gagner" href={href} aria-label={`${n} ${nom} à gagner : où et comment, dans « Ma collection »`}>
      <i className="finition-teinte teinte-a-gagner" aria-hidden="true">{`+${n}`}</i>
      <span aria-hidden="true">à gagner</span>
    </a>
  )
}

/**
 * Une rangée de pastilles : serrées d'un bord à l'autre quand elles sont
 * nombreuses, alignées à gauche quand elles sont peu. Les ligues seules en
 * gardent une (huit au plus : Auto, Sans et six ligues) ; les autres réglages
 * sont des grilles, depuis les calques du 26 novembre 2026.
 */
const rangee = (n: number) => 'loge-finitions-rangee' + (n < 6 ? ' rangee-courte' : '')

// ── Les calques de la pièce « Avatar » ───────────────────────────────────
// La maquette validée par le propriétaire le 26 novembre 2026
// (`retours/2026-11-26/la-piece-avatar/` : « calques + tenues c'est le
// top ») : la pièce empilait un réglage par rangée — la finition, la
// bordure, le motif, le sceau —, chacune montrant tout ce qu'il avait ;
// chez une collectionneuse, vingt-deux motifs sur quatre lignes, et ses
// avatars 192 px sous le menu (sa demande d'avant : « il ne faut pas
// afficher toutes les bordures que l'on a mais uniquement celle
// sélectionnée »). Un rail de calques les remplace, chacun l'aperçu de ce
// qu'il porte ; un seul calque ouvert, sa grille dessous, des cases comme
// celles des avatars, l'avatar porté en grand dans chacune.

const NOM_DU_CALQUE: Readonly<Record<CalqueDeLAvatar, string>> = { avatar: 'Avatar', version: 'Version', finition: 'Finition', bordure: 'Bordure', sceau: 'Sceau' }

/**
 * Une case de calque : l'avatar tel que ce choix l'habillerait, son nom
 * dessous ; l'étincelle d'« Auto » ou d'« Accordé », ce que l'application
 * choisit pour lui. Les états de la grille des avatars : montrée, à l'essai,
 * portée, neuve.
 */
function CaseDeCalque({
  etat,
  label,
  nom,
  dessin,
  auto = false,
  teinte,
  onClick,
}: {
  etat: EtatDUneCase
  label: string
  nom: string
  dessin: ReactNode
  auto?: boolean
  /** La teinte d'une finition, devant son nom : sur un avatar peint, la lumière de Mat, d'Argent ou d'Or se distinguait mal. */
  teinte?: string
  onClick: () => void
}) {
  return (
    <button type="button" className={'loge-case calque-case' + classesDUnAvatar(etat)} aria-pressed={etat.montre} aria-label={label + ceQueDitLaCase(etat, 'porté', 'nouveau')} onClick={onClick}>
      <span className="calque-dessin" aria-hidden="true">
        {dessin}
      </span>
      <span className="calque-nom" aria-hidden="true">
        {teinte && <i className={`finition-teinte teinte-${teinte}`} />}
        {nom}
      </span>
      {auto && (
        <span className="calque-auto" aria-hidden="true">
          <Icon name="sparkles" />
        </span>
      )}
    </button>
  )
}

/** « +3 à gagner », la dernière case d'une grille de calque : elle mène à leur ligne de « Ma collection ». */
function CaseAGagner({ n, nom, href }: { n: number; nom: string; href: string }) {
  if (n <= 0) return null
  return (
    <a className="loge-case calque-case calque-a-gagner" href={href} aria-label={`${n} ${nom} à gagner : où et comment, dans « Ma collection »`}>
      <b aria-hidden="true">{`+${n}`}</b>
      <span className="calque-nom" aria-hidden="true">
        à gagner
      </span>
    </a>
  )
}

/**
 * Sa finition, en grille (le calque « Finition ») : « Auto » — la plus belle
 * qu'il a, que chaque niveau qui en ouvre une nouvelle fait porter d'office ;
 * sous un Divin, sa propre lumière —, puis chacune de celles qu'il a, portée
 * par son avatar — sa lumière se voit, plus qu'une pastille de couleur —, et
 * ce qui reste compté au bout, vers leur ligne de « Ma collection », chacune
 * son niveau. Ni sa bordure ni sa gerbe : la finition est le sujet. Touchée,
 * elle s'essaie sur la carte de la loge.
 */
export function MesFinitions({ profil, essai, essayer, neufs }: PropsDUnePiece) {
  const vu = avecLEssai(profil, essai)
  // Sous un Divin, « Auto » lui laisse sa propre lumière (`finitionSur`) : la case le dit, à l'oreille.
  const divinPorte = divin(vu.legendaire)
  const montree = vu.finitionChoisie
  const plusBelle = meilleureFinition(profil.niveau)
  const siennes = FINITIONS.filter(f => profil.ouvertes.includes(f))
  const reste = FINITIONS.length - siennes.length
  const lAvatar = sonAvatar(vu)
  const uneCase = (cle: FinitionChoisie, nom: string, label: string) => {
    const montre = montree === cle
    const porte = profil.finitionChoisie === cle
    const neuve = cle !== 'auto' && !!neufs?.has(`finition:${cle}`)
    return (
      <CaseDeCalque
        key={cle}
        etat={{ montre, porte, neuve }}
        label={label}
        nom={nom}
        auto={cle === 'auto'}
        teinte={cle !== 'auto' ? cle : divinPorte ? 'divin' : plusBelle}
        dessin={<Avatar {...lAvatar} finition={finitionSur(vu.legendaire, cle, profil.niveau)} />}
        onClick={() => essayer({ finition: cle })}
      />
    )
  }
  return (
    <div className="loge-grille calque-grille" role="group" aria-label="Mes finitions">
      {divinPorte
        ? uneCase('auto', 'Auto', `Auto : la lumière de ${divinPorte.nom}`)
        : uneCase('auto', 'Auto', `Auto, toujours la plus belle : ${NOM_FINITION[plusBelle]}`)}
      {siennes.map(f => uneCase(f, NOM_FINITION[f], NOM_FINITION[f]))}
      <CaseAGagner n={reste} nom={reste > 1 ? 'finitions' : 'finition'} href="#collection-finitions" />
    </div>
  )
}

/*
 * Ni la bordure ni le sceau ne disent de phrase sous leur grille (le 17
 * novembre 2026, le propriétaire : « pas besoin de mettre du texte à chaque
 * fois, ça doit être compréhensible et intuitif. Ça fait perdre de la place
 * pour rien »). Ce qu'elles racontaient se lit encore dans « Ma collection » :
 * la fiche d'une bordure dit ses crans, celle d'un légendaire son sceau.
 */

/**
 * Sa bordure de ligue, en tête du calque « Bordure » (la maquette des
 * alliages, le 12 octobre 2026) : « Auto » — sa plus haute qui a un cran —,
 * « Sans », puis les bordures des ligues qu'il a atteintes en duel, chacune
 * autour de son avatar, et ce qui reste compté au bout, qui mène à leur ligne
 * de « Ma collection ». Huit au plus : une rangée de pastilles, sous son petit
 * titre, « Ligue » — son motif a sa grille dessous. Sans duel classé, comment
 * l'ouvrir, sur toutes ses lignes.
 */
export function MesBordures({ profil, essai, essayer, neufs }: PropsDUnePiece) {
  const vu = avecLEssai(profil, essai)
  const bordures = profil.bordures ?? []
  const montree = vu.bordureChoisie ?? 'auto'
  const portee = profil.bordureChoisie ?? 'auto'
  const finition = vu.finition
  if (bordures.length === 0) {
    return (
      <div className="loge-bordures">
        <p className="muted small">
          Ton premier duel classé ouvre la bordure de ta ligue ; chaque duel gagné dans la ligue, ou plus haut, y sertit un cran. <a href="/duels">Jouer un duel</a>
        </p>
      </div>
    )
  }
  const auto = bordurePortee('auto', bordures)
  const pastille = (cle: ChoixDeBordure, nom: string, bordure: BordureDeLigue | null, label: string) => {
    const montre = montree === cle
    const porte = portee === cle
    // Sertie à son douzième cran, elle est neuve aussi : ce cran-là se comptait en rouge sans se montrer nulle part.
    const neuve = cle !== 'auto' && cle !== AUCUNE_BORDURE && bordureNeuve(cle, neufs)
    return (
      <button
        key={cle}
        type="button"
        className={'finition-choix bordure-choix' + classesDUnAvatar({ montre, porte, neuve })}
        aria-pressed={montre}
        aria-label={label + ceQueDitLaCase({ montre, porte, neuve }, 'portée', 'nouvelle')}
        onClick={() => essayer({ bordure: cle })}
      >
        <span className="bordure-apercu" aria-hidden="true">
          {/* Autour de ce qu'il porte, un légendaire ou un Divin compris : l'emoji d'en dessous s'y montrait (le 14 octobre 2026). */}
          {bordure ? <Avatar {...sonAvatar(vu)} finition={finition} bordure={vu.motifChoisi ? { ...bordure, motif: vu.motifChoisi } : bordure} /> : <i className="bordure-sans" />}
        </span>
        <span aria-hidden="true">{nom}</span>
      </button>
    )
  }
  const reste = LIGUES.length - bordures.length
  return (
    <div className="loge-bordures">
      <span className="loge-sous-titre" id="loge-bordures-titre">
        Ligue
      </span>
      <div className={rangee(2 + bordures.length + (reste > 0 ? 1 : 0)) + ' loge-bordures-rangee'} role="group" aria-labelledby="loge-bordures-titre">
        {pastille('auto', 'Auto', auto, auto ? `Auto, ta plus haute : ${NOM_DE_LA_BORDURE[auto.ligue]}` : 'Auto, ta plus haute dès son premier cran')}
        {pastille(AUCUNE_BORDURE, 'Sans', null, 'Sans bordure')}
        {bordures.map(b => pastille(b.ligue, ligueParCle(b.ligue).court, b, `${NOM_DE_LA_BORDURE[b.ligue]}, ${ligueParCle(b.ligue).nom.toLowerCase()}`))}
        <PastilleAGagner n={reste} nom={reste > 1 ? 'bordures' : 'bordure'} href="#collection-bordures" />
      </div>
    </div>
  )
}

/**
 * Le motif de sa bordure, sous sa ligue (le 26 novembre 2026,
 * `shared/motifs.ts`), en grille : « Accordé » — d'office, le motif qui va à
 * l'avatar qu'il porte —, puis chacun de ceux qu'il tient, son avatar à sa
 * bordure du moment, et ce qui reste compté au bout, vers leur ligne de « Ma
 * collection ». Sans ses ailes ni sa gerbe : la bordure est le sujet, et les
 * ailes d'un Phénix éclaté en couvraient le haut — chaque pastille ressemblait
 * à sa voisine (`.calque-sujet`). La ligue garde son métal, son insigne et ses
 * crans : seul ce qui pousse change.
 */
export function MesMotifs({ profil, essai, essayer }: PropsDUnePiece) {
  const vu = avecLEssai(profil, essai)
  const bordures = profil.bordures ?? []
  // Sa bordure du moment, celle de l'essai comprise ; sans bordure portée, sa plus haute, pour voir le motif.
  const cadre = bordurePortee(vu.bordureChoisie ?? 'auto', bordures) ?? bordurePortee('auto', bordures) ?? bordures[bordures.length - 1]
  if (!cadre) return null
  const siens = profil.motifs ?? []
  const montre = vu.motifChoisi ?? null
  const porte = profil.motifChoisi ?? null
  const lAvatar = sonAvatar(vu)
  const uneCase = (cle: string | null, nom: string, label: string) => (
    <CaseDeCalque
      key={cle ?? 'accorde'}
      etat={{ montre: montre === cle, porte: porte === cle }}
      label={label}
      nom={nom}
      auto={cle === null}
      dessin={<Avatar {...lAvatar} finition={vu.finition} bordure={cle ? { ...cadre, motif: cle } : { ligue: cadre.ligue, crans: cadre.crans }} />}
      onClick={() => essayer({ motif: cle })}
    />
  )
  const reste = MOTIFS.length - siens.length
  return (
    <div className="loge-motifs">
      <span className="loge-sous-titre" id="loge-motifs-titre">
        Motif
      </span>
      <div className="loge-grille calque-grille calque-sujet" role="group" aria-labelledby="loge-motifs-titre">
        {uneCase(null, 'Accordé', 'Accordé à ton avatar, d’office')}
        {siens.map(k => {
          const m = leMotif(k)
          return m ? uneCase(k, m.nom.replace(/^(Les|Le|La|L’) ?/, ''), m.nom) : null
        })}
        <CaseAGagner n={reste} nom={reste > 1 ? 'motifs' : 'motif'} href="#collection-motifs" />
      </div>
    </div>
  )
}

/**
 * Le sceau de ses légendaires (le calque « Sceau ») : « Montré », d'office,
 * ou « Masqué » — chacun son avatar, l'étoile au sommet ou non. Le calque ne
 * paraît qu'à qui a déjà un légendaire scellé : rien à régler avant. Masqué,
 * le sceau reste à lui et compte partout ; seule la salle ne le voit plus,
 * comme la version d'origine d'un avatar éclaté.
 */
export function MonSceau({ profil, essai, essayer }: PropsDUnePiece) {
  const scelles = profil.scelles ?? []
  if (scelles.length === 0) return null
  const vu = avecLEssai(profil, essai)
  const montre = !vu.sceauMasque
  const porte = !profil.sceauMasque
  const sur = scelleMontre(vu, scelles)
  const uneCase = (montrer: boolean, nom: string) => (
    <CaseDeCalque
      key={nom}
      etat={{ montre: montre === montrer, porte: porte === montrer }}
      label={`Sceau ${nom.toLowerCase()}`}
      nom={nom}
      dessin={<Avatar avatar={vu.avatar} legendaire={sur} eclat={versionDe(vu, sur)} finition={vu.finition} sceau={montrer} />}
      onClick={() => essayer({ sceau: montrer })}
    />
  )
  return (
    <div className="loge-grille calque-grille calque-grille-3" role="group" aria-label="Mon sceau">
      {uneCase(true, 'Montré')}
      {uneCase(false, 'Masqué')}
    </div>
  )
}

/** Le légendaire que le sceau montre : celui qu'il porte s'il est scellé, sinon le premier des scellés — l'étoile ne se pose que sur eux. */
function scelleMontre(vu: PublicProfileDetail, scelles: readonly string[]): string {
  return vu.legendaire && scelles.includes(vu.legendaire) ? vu.legendaire : scelles[0]
}

/**
 * Un légendaire dans la version qu'il en montre — rare, sa matière, ou
 * d'origine —, essai compris : la carte le porte ainsi. Montré d'origine, le
 * Phénix orange d'un aperçu, sous un Phénix de glace sur la carte, se lisait
 * comme un autre avatar (le 26 novembre 2026).
 */
function versionDe(vu: PublicProfileDetail, legendaire: string): false | EclatPorte {
  const cible = cibleDeLEclat({ avatar: vu.avatar, legendaire }, vu.eclats)
  return cible ? eclatChez(vu, cible) : false
}

/**
 * La version de l'avatar montré (le calque « Version », depuis le 26 novembre
 * 2026 ; « Version rare » se touchait sur la carte, 30 px sous le doigt, et ses
 * matières s'ouvraient dans une feuille à part) : d'origine, rare, puis chaque
 * matière qu'il y a taillée — l'Opale quand les quatre y sont. Un avatar qui
 * n'a pas éclaté n'a que sa version d'origine ; le calque s'éteint alors
 * (`RailDesCalques`). Les matières à tailler se choisissent avec un Éclat en
 * réserve, dans la grille des avatars.
 */
export function MaVersion({ profil, essai, essayer }: PropsDUnePiece) {
  const vu = avecLEssai(profil, essai)
  const montre = avatarMontre(profil, essai)
  const cible = cibleDeLEclat(montre, profil.eclats)
  const eclate = !!cible && profil.eclats.includes(cible)
  const montree = cible ? eclatChez(vu, cible) : false
  const portee = cible ? eclatChez(profil, cible) : false
  const versions: { v: false | true | Matiere; nom: string }[] = [
    { v: false, nom: 'D’origine' },
    ...(eclate ? [{ v: true as const, nom: 'Rare' }, ...matieresOuvertes(profil.matieres?.[cible!] ?? []).map(m => ({ v: m, nom: NOM_DE_LA_MATIERE[m] }))] : []),
  ]
  return (
    <div className="loge-grille calque-grille calque-grille-3" role="group" aria-label="Sa version">
      {versions.map(({ v, nom }) => (
        <CaseDeCalque
          key={String(v)}
          etat={{ montre: montree === v, porte: eclate && portee === v }}
          label={v === false ? 'Version d’origine' : v === true ? 'Version rare' : `Taillé ${enMatiere(v)}`}
          nom={nom}
          dessin={<Avatar avatar={montre.avatar} legendaire={montre.legendaire ?? undefined} finition={vu.finition} eclat={v} />}
          onClick={() => eclate && cible && essayer({ eclat: { cle: cible, brille: v !== false, matiere: typeof v === 'string' ? v : null } })}
        />
      ))}
    </div>
  )
}

/**
 * Le rail des calques, sous la rangée des pièces : chacun l'aperçu de ce
 * qu'il porte — l'avatar, sa version, la teinte de sa finition, sa bordure et
 * son motif, son étoile —, l'étincelle de ce que l'application choisit pour
 * lui, le pointillé de l'essai, le point rouge du neuf. Le rail est le résumé
 * de la tenue autant que son sélecteur. Un seul arrêt de Tab, les flèches
 * passent au voisin, comme la rangée des pièces. « Version » s'éteint sur un
 * avatar qui n'a pas éclaté — il ne disparaît pas : le rail ne saute pas sous
 * le doigt.
 */
export function RailDesCalques({
  profil,
  essai,
  calques,
  actif,
  neufs,
  onChoisir,
}: {
  profil: PublicProfileDetail
  essai: Essai
  calques: readonly CalqueDeLAvatar[]
  actif: CalqueDeLAvatar
  neufs: ReadonlySet<CalqueDeLAvatar>
  onChoisir: (c: CalqueDeLAvatar) => void
}) {
  const liste = useRef<HTMLDivElement>(null)
  const vu = avecLEssai(profil, essai)
  const montre = avatarMontre(profil, essai)
  const cible = cibleDeLEclat(montre, profil.eclats)
  const eclate = !!cible && profil.eclats.includes(cible)
  const lAvatar = sonAvatar(vu)
  const borduree = bordurePortee(vu.bordureChoisie ?? 'auto', profil.bordures, vu.motifChoisi)
  const scelles = profil.scelles ?? []
  // Sa version : la gemme de l'Éclat, aux couleurs de la matière qu'il montre — grise, d'origine. L'avatar seul, d'origine,
  // y était, et la case « Avatar » aussi : le Phénix orange sous le Phénix de glace de la carte se lisait comme un autre.
  const version = eclate && cible ? eclatChez(vu, cible) : false
  const apercu: Record<CalqueDeLAvatar, ReactNode> = {
    // L'avatar tel que la carte le montre, dans sa version : « Avatar » et la carte ne disent pas deux choses.
    avatar: <Avatar {...lAvatar} />,
    version: <i className={'loge-gemme-eclat' + (version === false ? ' d-origine' : typeof version === 'string' ? ` av-matiere-${version}` : '')} />,
    finition: <i className={`finition-teinte teinte-${divin(vu.legendaire) && vu.finitionChoisie === 'auto' ? 'divin' : vu.finition}`} />,
    bordure: borduree ? <Avatar {...lAvatar} finition={vu.finition} bordure={borduree} /> : <i className="bordure-sans" />,
    sceau: scelles.length > 0 ? <Avatar avatar={vu.avatar} legendaire={scelleMontre(vu, scelles)} eclat={versionDe(vu, scelleMontre(vu, scelles))} sceau={!vu.sceauMasque} /> : null,
  }
  const essaye: Record<CalqueDeLAvatar, boolean> = {
    avatar: essai.avatar !== undefined || essai.legendaire !== undefined,
    version: !!essai.eclat,
    finition: essai.finition !== undefined,
    bordure: essai.bordure !== undefined || essai.motif !== undefined,
    sceau: essai.sceau !== undefined,
  }
  const auto: Partial<Record<CalqueDeLAvatar, boolean>> = { finition: vu.finitionChoisie === 'auto', bordure: !!borduree && !vu.motifChoisi }
  const touche = (e: KeyboardEvent, i: number) => {
    const j = ongletVise(e.key, i, calques.length)
    if (j === null) return
    e.preventDefault()
    onChoisir(calques[j])
    liste.current?.querySelectorAll<HTMLElement>('[role="tab"]')[j]?.focus()
  }
  return (
    <div ref={liste} className="loge-calques" role="tablist" aria-label="Ce que je règle de mon avatar" style={{ '--calques': calques.length } as CSSProperties}>
      {calques.map((c, i) => {
        const eteint = c === 'version' && !eclate
        return (
          <button
            key={c}
            id={`calque-${c}`}
            type="button"
            role="tab"
            aria-selected={actif === c}
            aria-controls={actif === c ? 'loge-calque' : undefined}
            aria-disabled={eteint || undefined}
            tabIndex={actif === c ? 0 : -1}
            className={'loge-calque' + (essaye[c] ? ' essaye' : '') + (eteint ? ' eteint' : '')}
            onClick={() => !eteint && onChoisir(c)}
            onKeyDown={e => touche(e, i)}
          >
            <span className="loge-calque-apercu calque-sujet" aria-hidden="true">
              {apercu[c]}
              {/* Une pastille à la fois, au même coin : le neuf d'abord, l'étincelle d'« Auto » une fois vu — l'une sur
                  l'autre, elles faisaient une tache. */}
              {auto[c] && !essaye[c] && !neufs.has(c) && (
                <span className="calque-auto">
                  <Icon name="sparkles" />
                </span>
              )}
              {neufs.has(c) && <span className="loge-neuf" />}
            </span>
            {NOM_DU_CALQUE[c]}
            {neufs.has(c) && <span className="sr-only">, du nouveau</span>}
          </button>
        )
      })}
    </div>
  )
}

/**
 * La pièce « Avatar » : le rail, puis le calque ouvert. La loge tient le
 * calque (`Loge.tsx`) : quitter la pièce et y revenir le retrouve.
 */
export function PieceDeLAvatar(props: PropsDUnePiece & { calque: CalqueDeLAvatar; onCalque: (c: CalqueDeLAvatar) => void }) {
  const { profil, essai, neufs, calque, onCalque } = props
  const calques = calquesDe(profil)
  const actif = calques.includes(calque) ? calque : 'avatar'
  return (
    <>
      <RailDesCalques profil={profil} essai={essai} calques={calques} actif={actif} neufs={calquesNeufs(neufs ?? [])} onChoisir={onCalque} />
      <div className="loge-calque-panneau" role="tabpanel" id="loge-calque" aria-labelledby={`calque-${actif}`}>
        {actif === 'avatar' && <MesAvatars {...props} />}
        {actif === 'version' && <MaVersion {...props} />}
        {actif === 'finition' && <MesFinitions {...props} />}
        {actif === 'bordure' && (
          <>
            <MesBordures {...props} />
            <MesMotifs {...props} />
          </>
        )}
        {actif === 'sceau' && <MonSceau {...props} />}
      </div>
    </>
  )
}

/**
 * L'emoji d'un maître des sentiers, un par branche : le titre « Maître de la forêt » se reconnaît à sa forêt. Écrits
 * ici, pour cette pièce seule — les sentiers se dessinent en portraits peints, qu'une pastille de titre ne porte pas —,
 * et tous d'avant Unicode 13 (`emojis.test.ts`).
 */
const EMOJI_DES_MAITRES: Readonly<Record<CleDeBranche, string>> = {
  monde: '🌍',
  mythes: '🏛️',
  oceans: '🌊',
  espace: '🚀',
  foret: '🌲',
  ecran: '🎬',
  scene: '🎭',
  contes: '📖',
  stade: '⚽',
  brigade: '🍳',
  arcade: '🎮',
  carnaval: '🎉',
}

/**
 * Ce qui représente un titre, devant son nom : l'emoji du trophée qui l'a ouvert (`hautFait`), celui du sentier d'un
 * maître, la couronne d'un champion du mois, la carte d'un défi du Cabinet. L'œil lit d'où il vient sans qu'une
 * phrase le dise — des dizaines de pastilles italiques se ressemblaient toutes (le souhait du propriétaire du
 * 17 novembre 2026). Rien pour une clé qui ne dit rien : la pastille garde son nom seul.
 */
export function emojiDUnTitre(cle: string): string {
  const h = hautFait(cle)
  if (h) return h.emoji
  const b = brancheDuMaitre(cle)
  if (b) return EMOJI_DES_MAITRES[b.key]
  if (moisDuChampion(cle)) return '👑'
  return nomDuTitreDuDefi(cle) ? '🃏' : ''
}

/**
 * Son titre, sous son prénom : chaque haut fait gagné ouvre le sien — son
 * nom, « L'Oracle », « La Lanterne Rouge » —, et chaque palier de maître des
 * sentiers du savoir le sien (« Maître de la forêt »). Il s'écrit sur sa
 * carte : la salle le lit en touchant son nom. Ceux qui restent à gagner se
 * comptent, sans se nommer : trente boutons fermés noyaient les siens — sauf
 * pour qui n'en a aucun, à qui la page dit comment gagner le premier. Touché,
 * un titre s'essaie sous son prénom, sur la carte de la loge.
 *
 * Du texte aligné, deux colonnes au téléphone, sans rien autour d'un titre (le
 * propriétaire, le 17 novembre 2026, devant la première refonte : « Cela prend trop
 * de place, c'est brouillon. Est ce qu'il n'y aurait pas moyen d'avoir quelque
 * chose de plus épuré ? Quitte à sortir de la DA et ne pas mettre les sortes de
 * bulles autour des titres ») : chaque titre, l'emoji de ce qui l'a ouvert puis son
 * nom en italique, dans une cellule de 44 px — la cible du doigt — où le nom tient
 * sur deux lignes sans que la rangée grandisse. Des pastilles encadrées, de largeur
 * qui varie, faisaient une mosaïque irrégulière où l'œil cherchait chaque nom. Son
 * état se dit sans bulle non plus, par la règle de toutes les pièces
 * (`classesDeLaVignette`) : ce que la carte montre s'écrit à l'or, un trait d'or
 * devant ; ce qu'il porte a sa coche d'or après le nom ; le neuf, le point rouge
 * devant l'emoji — et à l'oreille, « à l'essai », « porté », « nouveau ». L'en-tête
 * n'a plus de consigne (« Un trophée, un maître ou un défi en ouvre un. ») : « pas
 * besoin de mettre du texte à chaque fois, ça doit être compréhensible et intuitif.
 * Ça fait perdre de la place pour rien » (le propriétaire, le même jour) ; les
 * emojis disent d'où vient chaque titre.
 */
export function MonTitre({ profil, essai, essayer, neufs }: PropsDUnePiece) {
  // Les maîtres d'abord : un sentier gravi jusqu'au bout se dit en premier ;
  // puis les titres datés des champions du mois, du plus récent au plus ancien.
  const dates = profil.titresDates ?? []
  // Puis les défis du Cabinet tenus à l'Or, dans l'ordre des cartes : ni trophées ni maîtres, ils ne se comptent pas à gagner.
  const duCabinet = profil.titresDuCabinet ?? []
  const gagnes = [...maitresDe(profil.sentiers ?? {}).map(cleDeMaitre), ...dates, ...duCabinet, ...hautsFaitsGagnes(recompensesDe(profil.hautsFaits))]
  const aGagner = profil.hautsFaits.length - (gagnes.length - maitresDe(profil.sentiers ?? {}).length - dates.length - duCabinet.length)
  const porte = profil.titre ?? null
  const montre = essai.titre !== undefined ? essai.titre : porte
  // Ce que chaque titre dit de lui, à l'œil comme à l'oreille : montré par la carte, porté, nouveau.
  const etat = (cle: string | null): EtatDUneCase => ({ montre: montre === cle, porte: porte === cle, neuve: cle !== null && neufs?.has(cle) })
  const ligne = (cle: string | null, nom: string) => {
    const e = etat(cle)
    return (
      <button key={cle ?? 'aucun'} type="button" className={'loge-titre' + classesDeLaVignette(e)} aria-pressed={e.montre} onClick={() => essayer({ titre: cle })}>
        {/* Toujours là, même vide pour « Aucun » : les noms commencent tous au même endroit de leur colonne. */}
        <span className="loge-titre-emoji" aria-hidden="true">
          {cle === null ? '' : emojiDUnTitre(cle)}
        </span>
        <span className="loge-titre-nom">{nom}</span>
        {ceQueDitLaVignette(e) && <span className="sr-only">{ceQueDitLaVignette(e)}</span>}
      </button>
    )
  }
  // Sa pièce s'appelle « Titre » : l'en-tête dit ce qu'elle range, ceux qu'il a.
  return (
    <section className="loge-titres-piece">
      <EnteteDeLaPiece id="loge-titre-entete" titre="Mes titres" compte={gagnes.length > 0 ? `${gagnes.length} à toi` : undefined} />
      {/* Une grille de deux colonnes, des rangées régulières : chaque titre est un enfant direct, que `rendu-loge.ts` compte. */}
      <div className="loge-vignettes loge-titres" role="group" aria-labelledby="loge-titre-entete">
        {ligne(null, 'Aucun')}
        {gagnes.map(cle => ligne(cle, nomDuTitre(cle) ?? cle))}
      </div>
      {gagnes.length === 0 && <PremierHautFait profil={profil} />}
      {/* Chaque trophée ouvre le sien : ceux qui restent se comptent, et l'album dit comment les gagner. */}
      {aGagner > 0 && (
        <PiedDeLaPiece>
          <AGagner n={aGagner} un="titre" plusieurs="titres" href="#collection-trophees" />
        </PiedDeLaPiece>
      )}
    </section>
  )
}

/**
 * Le fond de sa carte : ce qu'on voit derrière elle quand quelqu'un touche
 * son nom. Rien d'autre ne change — ni l'écran commun, ni les classements.
 * Ceux qu'il a seulement ; ceux qui restent à gagner se voient dans sa
 * collection, avec ce qu'il faut pour les ouvrir, et ceux des savoirs à la
 * boutique. Touché, un fond s'essaie derrière la carte de la loge.
 *
 * En vignettes, comme la pièce « Avatar » (le souhait du propriétaire du 17
 * novembre 2026 : « pas pratique et peu lisible […] trop de scroll ») : le
 * décor réel, en petite carte, son nom dessous. L'état ne s'écrit plus sous
 * chaque case — « d'office », « porté », « ouvert » prenaient une ligne par
 * case : le cadre d'or, le halo, la coche et le point rouge le disent à
 * l'œil, `aria-label` à l'oreille.
 */
export function MonFond({ profil, essai, essayer, neufs }: PropsDUnePiece) {
  if (!profil.fonds) return null
  const porte = profil.fond ?? null
  const montre = essai.fond !== undefined ? essai.fond : porte
  // Ceux des savoirs s'achètent : la boutique les montre, la collection dit où gagner les autres.
  const aLaBoutique = FONDS_EN_BOUTIQUE.filter(f => !profil.fonds!.includes(f.key)).length
  // Les fonds du puits ne comptent pas parmi ceux « à gagner » tant que le puits est une surprise pour lui.
  const reste = fondsMontres(profil.fonds, profil.puitsMontre).filter(f => !profil.fonds!.includes(f.key) && !f.savoir).length
  const vignette = (cle: string | null, nom: string) => {
    const etat = { montre: montre === cle, porte: porte === cle, neuve: cle !== null && !!neufs?.has(cle) }
    return (
      <li key={cle ?? 'velours'}>
        <button type="button" className={'loge-vignette' + classesDeLaVignette(etat)} aria-pressed={etat.montre} aria-label={nom + ceQueDitLaVignette(etat)} onClick={() => essayer({ fond: cle })}>
          <span className="loge-vignette-image" aria-hidden="true">
            <span className={'fond-apercu' + (cle ? ` carte-fond fond-${cle}` : '')} />
          </span>
          <span className="loge-vignette-nom">{nom}</span>
        </button>
      </li>
    )
  }
  return (
    <>
      {/* Compté comme sa ligne de la collection : le Velours, à tout le monde, n'en est pas. */}
      <EnteteDeLaPiece id="loge-fonds" titre="Mes fonds" compte={profil.fonds.length > 0 ? `${profil.fonds.length} à toi` : undefined} />
      <ul className="loge-vignettes loge-vignettes-fonds" aria-labelledby="loge-fonds">
        {vignette(null, 'Velours')}
        {FONDS.filter(f => profil.fonds!.includes(f.key)).map(f => vignette(f.key, f.nom))}
      </ul>
      {/* Sans fond à acheter, la boutique n'a rien à montrer à ce rayon : pas de lien vers un rayon vide. */}
      {(aLaBoutique > 0 || reste > 0) && (
        <PiedDeLaPiece>
          {aLaBoutique > 0 && <VersLaBoutique n={aLaBoutique} href="/boutique#fonds" />}
          <AGagner n={reste} un="fond" plusieurs="fonds" href="#collection-fonds" />
        </PiedDeLaPiece>
      )}
    </>
  )
}

/**
 * Sa gerbe : ce qui éclate sur son téléphone à une bonne réponse, en soirée,
 * au quiz du jour et en campagne. Pour lui seul — ni la salle ni l'écran
 * commun n'en voient rien. « Aucune » d'abord, pour qui n'en veut pas ;
 * celles qu'il a éclatent au toucher, et s'essaient. Celles qui restent à
 * gagner éclatent dans sa collection, pour qu'on sache ce qu'on vise
 * (`GerbesDeLaCollection`).
 *
 * Quatre par rangée au téléphone — vingt-cinq gerbes faisaient neuf rangées
 * de 145 px, trois à trois : chacune en petit bouquet de ses trois premières
 * particules, à une seule taille de police (règle `css.md`), le nom dessous.
 */
export function MaGerbe({ profil, essai, essayer, neufs }: PropsDUnePiece) {
  // L'aperçu : la gerbe qu'on vient de toucher éclate, une fois par toucher.
  const [apercu, setApercu] = useState<{ cle: string; n: number } | null>(null)
  if (!profil.gerbes) return null
  // La gerbe portée se lit résolue : null, il n'en veut aucune.
  const porte = profil.gerbe ?? null
  const montre = essai.gerbe !== undefined ? (essai.gerbe === AUCUNE_GERBE ? null : essai.gerbe) : porte
  // Celle du puits ne se compte pas à gagner tant qu'il reste une surprise pour lui (`gerbesMontrees`).
  const reste = gerbesMontrees(profil.gerbes, profil.puitsMontre).filter(g => !profil.gerbes!.includes(g.key)).length
  const vignette = (g: (typeof GERBES)[number] | null) => {
    const cle = g ? g.key : null
    const nom = g ? g.nom : 'Aucune'
    const etat = { montre: montre === cle, porte: porte === cle, neuve: cle !== null && !!neufs?.has(cle) }
    return (
      <li key={cle ?? 'aucune'}>
        <button
          type="button"
          className={'loge-vignette' + classesDeLaVignette(etat)}
          aria-pressed={etat.montre}
          aria-label={nom + ceQueDitLaVignette(etat, 'portée', 'nouvelle')}
          onClick={() => {
            if (g) setApercu(a => ({ cle: g.key, n: (a?.n ?? 0) + 1 }))
            essayer({ gerbe: g ? g.key : AUCUNE_GERBE })
          }}
        >
          <span className="loge-vignette-image" aria-hidden="true">
            {g ? (
              <span className="gerbe-bouquet">
                {g.particules.slice(0, 3).map((p, i) => (
                  <span key={i}>{p}</span>
                ))}
              </span>
            ) : (
              <span className="gerbe-aucune" />
            )}
          </span>
          <span className="loge-vignette-nom">{nom}</span>
        </button>
      </li>
    )
  }
  return (
    <>
      <EnteteDeLaPiece id="loge-gerbes" titre="Mes gerbes" compte={`${profil.gerbes.length} à toi`} />
      <ul className="loge-vignettes loge-vignettes-gerbes" aria-labelledby="loge-gerbes">
        {vignette(null)}
        {GERBES.filter(g => profil.gerbes!.includes(g.key)).map(g => vignette(g))}
      </ul>
      <PiedDeLaPiece>
        <AGagner n={reste} un="gerbe" plusieurs="gerbes" href="#collection-gerbes" />
      </PiedDeLaPiece>
      {apercu && <GerbeDeJuste key={apercu.n} cle={apercu.cle} />}
    </>
  )
}
