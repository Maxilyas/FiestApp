import { Fragment, useId } from 'react'
import type { ApparenceDeLAvatar, Finition } from '../../../shared/profil'
import type { BordureDeLigue } from '../../../shared/duels'
import type { SonApparence } from '../../../shared/campagne'
import { legendaire as legendaireDe } from '../../../shared/legendaires'
import { divin as divinDe } from '../../../shared/divins'
import { portrait as portraitDe } from '../../../shared/branches'
import { formeDeCompagnon } from '../../../shared/compagnons'
import { motifAccorde } from '../../../shared/motifAccorde'
import { MATRICE_DE_LA_LUMIERE, enMatiere, tablesDeLaMatiere, type Matiere } from '../../../shared/matieres'
import { dessinDuCompagnon, dessinDuPortrait, lumineuse, sortesDe, sortesDesAvatars, useDessins } from './medaillons'

interface Props {
  /** L'emoji — il ne change jamais : Alice reste le renard. */
  avatar: string
  /** Sa finition, s'il joue avec un profil. Absente = l'emoji nu, comme avant. */
  finition?: Finition
  /**
   * Ce qu'il porte a éclaté pour lui — l'emoji, ou le légendaire : il brille,
   * et lui seul. Sa version rare (`true`), ou la matière qu'il en porte
   * (`shared/matieres.ts`).
   */
  eclat?: boolean | Matiere
  /** L'avatar dessiné qu'il porte à la place de l'emoji : un légendaire, un Divin, un portrait des branches. */
  legendaire?: string
  /** La classe de taille du contexte (`lb-avatar`, `podium-avatar`…). */
  className?: string
  /**
   * Regardé en grand — l'avatar touché sur la carte d'un joueur — : son
   * dessin prend ses grands fichiers, et le reflet d'un légendaire suit le
   * doigt. Partout ailleurs, à la taille d'un prénom, les petits suffisent.
   */
  grand?: boolean
  /** Sa bordure de ligue, s'il en porte une là où ses duels sont lus avec lui : la loge, sa carte, les duels. */
  bordure?: BordureDeLigue | null
  /**
   * Le légendaire qu'il porte est scellé — il en tient la voie d'origine
   * (`Distinctions.sceau`) : l'étoile du zénith au sommet de son cercle.
   * Sans effet sur tout le reste.
   */
  sceau?: boolean
}

/**
 * L'avatar d'un joueur, avec ce que son profil lui a gagné.
 *
 * Le parti pris : **l'emoji ne change jamais**. Ce qui change, c'est la
 * finition autour — un halo, une couronne, un voile irisé. Aucun nouvel objet
 * à dessiner, ça tient à l'échelle d'un vidéoprojecteur, et chacun garde
 * l'animal auquel la salle l'associe.
 *
 * Sauf pour qui a gagné un avatar légendaire et choisi de le porter : un
 * médaillon dessiné, à la taille de l'emoji, prend sa place, et la finition
 * devient son cercle — pas un halo de plus autour du sien. Si l'Éclat est
 * tombé sur ce légendaire-là, il porte sa version rare — ou la matière que
 * d'autres Éclats y ont taillée (`shared/matieres.ts`), sur un emoji comme sur
 * un médaillon. La gemme de l'Éclat ne se pose plus qu'au coin d'un médaillon
 * peint, dans une liste, où sa peinture rare ne se lit plus (`styles.css`) :
 * sur un emoji, qui change de couleurs et prend un halo, et sur un compagnon,
 * qui change de ciel, elle n'était « pas très jolie » (le propriétaire, le
 * 3 novembre 2026).
 *
 * Un Divin prend la place de l'emoji lui aussi, avec sa propre lumière — et
 * s'habille à sa façon (le 22 novembre 2026, la maquette
 * `retours/2026-11-22/divins-habilles/` ; jusque-là, ni finition ni bordure).
 * Sa finition n'arrive ici que si son joueur l'a épinglée (`finitionSur`,
 * `shared/profil.ts` : en `auto`, le serveur dit `mat`) : un métal teinte ses
 * rayons, sans cercle — un halo rond autour d'un bijou qui ne l'est pas
 * l'abîmait, la maquette l'a montré — ; une lumière du 15 au 50 s'ajoute à
 * sa lumière à lui, depuis le 1er décembre 2026 (elle en prenait la place, et
 * le Divin d'un joueur qui avait épinglé Orage n'avait plus rien de divin sur
 * sa carte : `retours/2026-12-01/divins-et-lumieres/`). Sous une bordure de
 * ligue, ses rayons passent derrière elle et en sortent (`Gloire`,
 * `Divin.tsx`), sous une lumière comme sans, et le bijou grandit un peu pour
 * passer franchement par-dessus son fil. Ni Éclat ni matière, toujours.
 *
 * Un portrait des branches (`Portrait.tsx`) se porte comme un légendaire :
 * la finition devient son cercle, l'Éclat son ciel rare. Un compagnon de la
 * boutique (`Compagnon.tsx`) comme un portrait — l'Éclat passe son monde sous
 * son ciel rare, sous toutes ses formes, et n'y taille aucune matière : la
 * métamorphose qu'il lui ouvre est une forme de plus, qu'on porte en la
 * choisissant.
 *
 * Les trois dernières finitions — Prisme, Aurore, Constellation — ont en
 * plus leur lumière (`Lumiere.tsx`), autour de l'emoji comme du médaillon :
 * le Diamant, les Voiles, l'Astrolabe. Elle arrive à la demande, comme les
 * dessins ; en l'attendant, l'emoji garde son halo d'avant.
 *
 * Un invité anonyme n'a ni finition ni éclat : il rend exactement ce que la
 * page rendait avant, un emoji et rien d'autre.
 *
 * La bordure de ligue des duels (`Bordure.tsx`) se pose autour, derrière
 * l'emoji ou le médaillon — ce qui sort d'un médaillon passe par-dessus elle,
 * comme par-dessus son anneau — et devant la lumière d'une finition, dont
 * elle prend la place des anneaux. Au métal de sa ligue : la finition ne la
 * teint pas. Sous un Divin aussi, sa gloire derrière elle.
 *
 * Les dessins arrivent à la demande (`medaillons.ts`) : le temps qu'ils
 * arrivent, c'est l'emoji qui tient la place. Les pages les font venir avant
 * d'en avoir besoin, sauf une fois : le premier porteur de médaillon qui
 * entre dans une salle d'anonymes se montre en emoji sur chaque téléphone,
 * le temps d'un aller-retour (~200 ms en 4G), puis en médaillon. Une fois
 * par page, et pas de remède bon marché — attendre retarderait son arrivée
 * chez tout le monde, précharger ferait tout télécharger à chacun.
 */
/**
 * Un point sans lissage, sous l'avatar dessiné — invisible : un pixel à deux
 * centièmes d'opacité, que l'emoji ou le médaillon recouvre.
 *
 * Il ne dessine rien : il change la façon dont Chrome peint le calque qui le
 * porte. Un calque riche en tracés se peint en multi-échantillonnage (MSAA),
 * sauf s'il contient un dessin sans lissage — Chrome y renonce alors pour
 * tout le calque, et lisse chaque tracé à part. Or tout indique que c'est
 * dans ce mode qu'un téléphone Android (Mali-G52, pilote r49p1 « bet0 »,
 * Chrome 157) perdait ses tuiles : au classement du quiz du jour, toute
 * tuile que touchait un avatar aux Abysses — les tentacules de ses méduses
 * sont des traits, que Chrome trace en MSAA — rendait à la place de ses
 * lignes ce qui traînait dans la mémoire de la carte graphique (quatre
 * retours du même téléphone, du 9 au 14 novembre 2026 ; la panne ne se
 * rejoue pas ici : règle `css.md`, `retours/2026-11-14/friture.md`).
 *
 * `shape-rendering` est la seule façon de dire « sans lissage » à un dessin.
 * Un composant, pas une constante : un JSX évalué au chargement du module
 * demande React avant que la page l'ait posé. La feuille l'ôte de l'écran
 * commun (`.host`), que rien de cela ne concerne, et `?sans=sonde` l'ôte
 * d'une page pour vérifier ce qu'il change (`main.tsx`).
 */
function SansLissage() {
  return (
    <svg className="av-sans-lissage" width="1" height="1" viewBox="0 0 1 1" aria-hidden="true" focusable="false">
      <rect width="1" height="1" fill="currentColor" fillOpacity="0.02" shapeRendering="crispEdges" />
    </svg>
  )
}

export function Avatar({ avatar, finition, eclat, legendaire, className, grand, bordure, sceau }: Props) {
  const divin = legendaire && divinDe(legendaire) ? legendaire : null
  const porte = !divin && legendaire && legendaireDe(legendaire) ? legendaire : null
  const tete = legendaire && portraitDe(legendaire) ? legendaire : null
  const forme = legendaire && formeDeCompagnon(legendaire) ? legendaire : null
  const dessins = useDessins(...sortesDesAvatars([{ legendaire, finition, bordure }]))
  const { Legendaire, Divin, Gloire, Portrait, Compagnon, Lumiere, Bordure, Sceau } = dessins
  // Son portrait, son compagnon, s'il est arrivé : l'emoji tient la place en attendant.
  const portrait = tete && Portrait && dessinDuPortrait(dessins, tete) ? tete : null
  const compagnon = forme && Compagnon && dessinDuCompagnon(dessins, forme) ? forme : null
  // La lumière de sa finition, si elle est arrivée. Sous un Divin, elle s'ajoute à la sienne.
  const lumiere = Lumiere ? lumineuse(finition) : null
  // Sa bordure de ligue, si elle est arrivée.
  const cadre = Bordure && bordure ? bordure : null
  // La gloire d'un Divin bordé : ses rayons derrière sa bordure, sous la lumière d'une finition aussi (le 1er décembre 2026).
  const gloire = !!divin && !!Divin && !!Gloire && !!cadre
  // La matière qu'il porte : jamais sous un Divin, ni sous un compagnon, que l'Éclat passe sous son ciel rare sans le tailler.
  const matiere = typeof eclat === 'string' && !divin && !compagnon ? eclat : null
  const classes = ['av']
  if (className) classes.push(className)
  const eclate = () => {
    if (!eclat) return
    classes.push('av-eclat')
    if (matiere) classes.push('av-matiere', `av-matiere-${matiere}`)
  }
  if (divin) {
    // En attendant son dessin, l'emoji n'a ni halo ni Éclat : le métal d'une finition ne teint que la lumière du bijou.
    if (Divin) classes.push('av-divin')
  } else if (porte && Legendaire) {
    classes.push('av-legendaire')
    eclate()
  } else if (portrait || compagnon) {
    // Un compagnon se tient comme un portrait : un disque peint, à sa place.
    classes.push('av-portrait')
    eclate()
  } else {
    if (finition && finition !== 'mat') classes.push(`av-${finition}`)
    eclate()
  }
  if (lumiere) classes.push('av-lumiere')
  if (cadre) classes.push('av-bordure')
  // Son sceau : sur un légendaire seulement, dessiné — jamais sur l'emoji qui l'attend.
  const scelle = !!sceau && !!porte && !!Legendaire && !!Sceau
  if (scelle) classes.push('av-scelle')
  const dedans = (
    <>
      {/* Avant la bordure : elle passe devant ses rayons, qui sortent entre ses feuilles. Dans la lumière d'une finition, devant ce qu'elle pose derrière lui. */}
      {gloire && Gloire && divin && <Gloire cle={divin} finition={finition} />}
      {/* Derrière l'avatar : le débord d'un médaillon passe par-dessus elle. */}
      {/* Son motif : celui qu'il a choisi, sinon celui qui va à ce qu'il porte (`motifAccorde`, le 26 novembre 2026). */}
      {cadre && Bordure && <Bordure ligue={cadre.ligue} crans={cadre.crans} motif={cadre.motif ?? motifAccorde(legendaire ?? avatar)} />}
      <span className="av-emoji">
        {divin && Divin ? (
          <Divin cle={divin} grand={grand} finition={finition} />
        ) : porte && Legendaire ? (
          <Legendaire cle={porte} finition={finition} eclat={eclat} grand={grand} />
        ) : portrait && Portrait ? (
          <Portrait cle={portrait} finition={finition} eclat={eclat} grand={grand} />
        ) : compagnon && Compagnon ? (
          <Compagnon cle={compagnon} finition={finition} grand={grand} eclat={!!eclat} />
        ) : matiere ? (
          <EmojiEnMatiere avatar={avatar} matiere={matiere} />
        ) : (
          avatar
        )}
      </span>
      {/* Devant tout, ce qui déborde compris : l'étoile couronne le cercle, ou la bordure. */}
      {scelle && Sceau && <Sceau finition={finition ?? 'mat'} />}
    </>
  )
  // Tout ce qui se dessine en vecteurs autour de l'emoji ou à sa place : un emoji nu n'en a pas.
  const dessine = !!lumiere || !!cadre || classes.includes('av-divin') || classes.includes('av-legendaire') || classes.includes('av-portrait') || !!matiere
  return (
    <span className={classes.join(' ')}>
      {lumiere && Lumiere ? (
        <Lumiere finition={lumiere} medaillon={!!((porte && Legendaire) || (divin && Divin) || portrait || compagnon)} bordure={!!cadre}>
          {dedans}
        </Lumiere>
      ) : (
        dedans
      )}
      {/* En dernier : sous l'emoji et le médaillon quand même (`z-index`), et rien de ce qui précède ne change de place. */}
      {dessine && <SansLissage />}
    </span>
  )
}

/**
 * Un emoji taillé dans une matière : sa lumière devient la matière, du sombre
 * au clair (`tablesDeLaMatiere`), comme le décor d'un portrait éclaté prend
 * son ciel rare. Dans un SVG, à la taille de l'emoji qu'il remplace : un
 * filtre posé sur du texte HTML ne tient pas sur tous les téléphones. Le nom
 * de son filtre est le sien seul — le premier d'un nom gagnait la page.
 */
function EmojiEnMatiere({ avatar, matiere }: { avatar: string; matiere: Matiere }) {
  const id = `av-matiere-${matiere}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const [r, g, b] = tablesDeLaMatiere(matiere)
  return (
    <svg className="av-emoji-matiere" viewBox="0 0 100 100" role="img" aria-label={`${avatar} ${enMatiere(matiere)}`}>
      <filter id={id} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={MATRICE_DE_LA_LUMIERE} />
        <feComponentTransfer>
          <feFuncR type="table" tableValues={r} />
          <feFuncG type="table" tableValues={g} />
          <feFuncB type="table" tableValues={b} />
        </feComponentTransfer>
      </filter>
      <text x="50" y="50" dominantBaseline="central" textAnchor="middle" fontSize="86" filter={`url(#${id})`}>
        {avatar}
      </text>
    </svg>
  )
}

/**
 * Un avatar tel que son joueur le porte — sa finition, son légendaire ou son
 * portrait, son Éclat (`SonApparence`) —, l'emoji seul, tel quel, s'il ne
 * porte rien : les écrans des duels et la partie qui les joue. L'emoji seul y
 * montrait l'écureuil d'en dessous à qui porte un légendaire, que le
 * classement de la même page montrait peint (le retour du propriétaire du
 * 13 octobre 2026). Sans bordure : là, l'anneau de sa ligue la dit déjà.
 */
export function Visage({ avatar, apparence }: { avatar: string; apparence?: SonApparence }) {
  return apparence ? (
    <Avatar avatar={avatar} finition={apparence.finition} legendaire={apparence.legendaire} eclat={apparence.eclat} sceau={apparence.sceau} />
  ) : (
    <>{avatar}</>
  )
}

/** Un avatar tel qu'une ligne le reçoit : son emoji, et ce qu'il porte à sa place, à plat (`ApparenceDeLAvatar`). */
export type AvatarAPlat = { avatar: string } & ApparenceDeLAvatar

/**
 * Son avatar dans une phrase, à la taille du texte : celui qu'il porte. Ces
 * phrases recopiaient l'emoji — qui portait le Phénix y redevenait renard,
 * aux vainqueurs du défi de la semaine, d'hier au quiz du jour, au souvenir,
 * au bilan (le retour du propriétaire du 14 octobre 2026 : « cela doit être
 * une seule entité »).
 */
export function AvatarEnLigne({ de }: { de: AvatarAPlat }) {
  return <Avatar className="av-en-ligne" avatar={de.avatar} finition={de.finition} legendaire={de.legendaire} eclat={de.eclat} sceau={de.sceau} />
}

/** Des joueurs nommés dans une phrase, chacun son avatar, à la française : « 🦊 Léa », « 🦊 Léa et 🐻 Tom », « 🦊 Léa, 🐻 Tom et 🐸 Zoé ». */
export function Nommes({ joueurs }: { joueurs: readonly (AvatarAPlat & { nom: string })[] }) {
  return (
    <>
      {joueurs.map((j, i) => (
        <Fragment key={i}>
          {i > 0 && (i === joueurs.length - 1 ? ' et ' : ', ')}
          <AvatarEnLigne de={j} /> {j.nom}
        </Fragment>
      ))}
    </>
  )
}

/** Leurs avatars seuls, à la file, devant la phrase qui les nomme : « 🦊 🐻 Hugo et Zoé ont gagné hier. » */
export function AvatarsEnLigne({ joueurs }: { joueurs: readonly AvatarAPlat[] }) {
  return (
    <>
      {joueurs.map((j, i) => (
        <Fragment key={i}>
          <AvatarEnLigne de={j} />{' '}
        </Fragment>
      ))}
    </>
  )
}

/**
 * Un médaillon seul, légendaire, Divin, portrait ou compagnon, hors d'un
 * avatar : la fin de soirée, la carte d'un joueur. En attendant son dessin, sa place est
 * gardée, vide — il n'y a pas d'emoji à montrer à la place d'un médaillon
 * qu'on vient de gagner. Si son dessin n'arrivera plus (`perdus`), c'est à
 * la page de dire autre chose : la carte cache sa galerie, la fin de soirée
 * mène au profil.
 *
 * `grand` : il se regarde (la fin de soirée, sa descente) — ses images
 * peintes y prennent leurs grands fichiers ; la galerie d'une carte, à 40
 * pixels, garde les petits.
 */
export function Dessin({ cle, verrouille, grand }: { cle: string; verrouille?: boolean; grand?: boolean }) {
  const divin = !!divinDe(cle)
  const portrait = !!portraitDe(cle)
  const compagnon = !!formeDeCompagnon(cle)
  const dessins = useDessins(...sortesDe([cle]))
  const { Legendaire, Divin, Portrait, Compagnon } = dessins
  if (divin && Divin) return <Divin cle={cle} verrouille={verrouille} grand={grand} />
  if (portrait && Portrait && dessinDuPortrait(dessins, cle)) return <Portrait cle={cle} verrouille={verrouille} grand={grand} />
  if (compagnon && Compagnon && dessinDuCompagnon(dessins, cle)) return <Compagnon cle={cle} verrouille={verrouille} grand={grand} />
  if (!divin && !portrait && !compagnon && Legendaire) return <Legendaire cle={cle} verrouille={verrouille} grand={grand} />
  return <span className={divin ? 'dv' : portrait || compagnon ? 'pt' : 'lg'} aria-hidden="true" />
}
