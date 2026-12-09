import type { GrandPrixStore } from '../core/grandPrix'
import type { InvasionStore } from '../core/invasion'
import type { InvasionEnVue } from '../../../shared/invasion'
import express, { type Express, type Request } from 'express'
import type { Sphinx } from '../core/sphinx'
import { wrap } from '../core/http'
import type { ProfileRec, ProfileStore } from './profiles'
import type { AuthStore } from './store'
import type { ArchiveStore } from '../core/archive'
import { dummyHash, passwordProblem, verifyPassword } from './password'
import {
  clearPlayerCookie,
  clearSessionCookie,
  clientIp,
  loginBudgetOf,
  readPlayerToken,
  readSessionToken,
  setPlayerCookie,
  setSessionCookie,
} from './http'
import { Budget } from '../core/budget'
import { isValidLogin, normalizeLogin } from '../../../shared/space'
import type { JourStore } from '../core/jour'
import { CATALOGUE_DES_PRIX } from '../core/stats'
import { ecussonsDe } from '../../../shared/ecussons'
import { ANNONCE_MS, distinctions, type ProfilDAccueil } from '../../../shared/profil'
import type { CarteDeJoueur } from '../../../shared/carte'
import { carteDuProfil } from '../core/carte'
import type { CampagneStore } from '../core/campagne'
import type { CabinetStore } from '../core/cabinet/magasin'
import type { Collectionneurs } from '../core/collectionneurs'
import { accueilDuCabinet } from '../core/cabinet/vue'
import type { CabinetDAccueil } from '../../../shared/cabinet/vues'
import type { PuitsStore } from '../core/puits'
import type { PuitsDAccueil } from '../../../shared/puits/vues'
import { annonceDuPuits, descellerLePuits, type DepsDesRoutesDuPuits } from '../puits'
import { annonceDeLAnnee } from '../annee'
import { jourDe } from '../../../shared/jour'
import { lireEnvie } from '../../../shared/envie'
import { millesimeDe, periodeDu } from '../../../shared/saisons'
import { cleDuTimbre } from '../../../shared/timbres'
import { lireEquipesPreparees, type EquipePreparee } from '../../../shared/teams'
import { ceQuIlAPorter, nouveautes, retenirLesVus } from '../../../shared/loge'
import { compteDesNouveautes, lireLesVus, type NouveautesDeLaLoge } from '../../../shared/piecesDeLaLoge'

interface ProfileApiDeps {
  profiles: ProfileStore
  /** Pour dire chez qui une soirée passée s'est jouée, dans l'historique. */
  auth: AuthStore
  /** Le titre de chaque soirée de « Mes soirées », et qui l'on y était. */
  archives: ArchiveStore
  /**
   * Les espaces dont la soirée en cours compte ce profil parmi ses invités :
   * « Rejoindre une soirée » redemandait le nom de celle où l'on jouait déjà.
   */
  soireesOuJeJoue: (profileId: string) => string[]
  /** Ouvre le salon d'un espace et rend son code — le même tant qu'il vaut ; les équipes préparées s'y posent s'il n'en a pas. */
  ouvrirSalon: (spaceId: string, opts?: { auto?: boolean; commencer?: boolean; equipes?: readonly EquipePreparee[] | null }) => Promise<string | null>
  /** En ligne, le cookie ne voyage qu'en HTTPS. */
  online: boolean
  /** Un profil a changé ce que la salle voit de lui (finition, légendaire) : les soirées où il joue le rediffusent. */
  profilChange: (profileId: string) => void
  /** Son quiz du jour, pour sa page : médailles, série, podiums, derniers jours. */
  jour: JourStore
  /** L'horloge du quiz du jour, que les tests avancent : la boutique y lit ses saisons. */
  maintenant: () => number
  /**
   * Ses sentiers, pour le bouton de la campagne sur l'accueil : ses vies et
   * celui qu'il avance ; le défi de la semaine ; ses duels, pour le leur ; les
   * questions qu'il a signalées et dont sa remarque a servi, pour le
   * remercier — d'un seul lot (`accueilDe`). Et sa page, son solde et ses
   * paliers (`duProfil`).
   */
  campagne: Pick<CampagneStore, 'accueilDe' | 'duProfil'>
  /**
   * Sa traversée, pour le bouton du Cabinet sur l'accueil (`CabinetStore.accueil`,
   * puis `accueilDuCabinet`) : lue en mémoire seulement, sans un aller-retour.
   * Absent là où le Cabinet est fermé : le bouton ne s'y montre pas.
   */
  cabinet?: Pick<CabinetStore, 'accueil'>
  /** Le puits du Sphinx, là où il existe : son résumé de mémoire sur l'accueil, et son descellement quand un joueur tient ses douze maîtres. */
  puits?: Pick<DepsDesRoutesDuPuits, 'puits' | 'maintenance' | 'ici' | 'ouvrirATous'> & { puits: Pick<PuitsStore, 'accueil' | 'noterLOuverture' | 'ouvertureEnMemoire'> }
  /** Le Grand Prix du jour, pour l'accueil : rien de la mémoire les jours où rien ne court (`core/grandPrix.ts`). */
  grandPrix?: Pick<GrandPrixStore, 'accueilDe'>
  /**
   * L'Invasion, de l'ouverture de sa saison à trois jours après sa fin
   * (`InvasionStore.enVuePour`) : l'accueil pose son épingle, son point d'or
   * quand un assaut l'attend, et l'annonce tant qu'il n'a pas vu son tutoriel.
   */
  invasion?: Pick<InvasionStore, 'enVuePour'>
  /**
   * Sa place parmi les collectionneurs, pour le gros bouton de sa page
   * (`Collectionneurs.resume`) : de mémoire seule, au dernier relevé — rien
   * tant qu'il n'est pas relu.
   */
  collectionneurs?: Pick<Collectionneurs, 'resume'>
  /**
   * Le Sphinx de l'accueil : la phrase retrouvée par tous qu'il annonce en tête
   * de l'accueil, jusqu'à ce qu'il la touche (`annoncesDeLAccueil`, de sa mémoire) — sa
   * page ouverte pour ce profil seulement (`ferme`), sans quoi la carte
   * mènerait à un album qui n'en dit rien.
   */
  sphinx?: { sphinx: Pick<Sphinx, 'annoncesDeLAccueil' | 'annoncesDesDescentes'>; ferme: (req: Request) => boolean }
  /**
   * L'année d'un joueur (`shared/annee.ts`) : l'année que la page montre, et si sa page s'ouvre à qui demande — l'accueil
   * l'annonce tant qu'il ne l'a pas ouverte (`annonceDeLAnnee`), de mémoire.
   */
  annee?: { anneeDuJour: () => number; ouverte: (req: Request) => boolean }
}

/**
 * S'inscrire, se connecter, se relire : les routes du profil joueur.
 *
 * Rien ici n'est nécessaire pour jouer — l'invité anonyme ne passe par aucune
 * de ces routes et ne perd rien. Un profil ajoute de la mémoire, pas un droit
 * d'entrée.
 */
export function mountProfileApi(app: Express, deps: ProfileApiDeps) {
  const { profiles } = deps
  const small = express.json({ limit: '4kb' })
  // Ce qu'il a vu dans sa loge, pièce par pièce : deux cents clés et plus pour qui a beaucoup gagné.
  const moyen = express.json({ limit: '32kb' })
  // La même réserve que `/api/auth/login` : un profil rattaché ouvre la
  // console de son espace, ses portes comptent donc avec celle du compte.
  const budget = loginBudgetOf(app)
  /**
   * Les inscriptions par adresse. Plus serré que les connexions : on veut
   * qu'une tablée partage sans mal la même adresse en 4G, pas qu'un script
   * remplisse la base de profils fantômes.
   */
  const inscriptions = new Budget(10, 5, { skipLoopback: true })
  /**
   * Les espaces créés par adresse : un salon par profil, et quelques profils
   * derrière une même box. Un script qui créerait des profils pour remplir
   * la base d'espaces s'arrête ici, après l'inscription.
   */
  const espacesCrees = new Budget(5, 1 / 6, { skipLoopback: true })
  const noStore = (res: express.Response) => res.set('Cache-Control', 'no-store')
  /**
   * « Chez Bob » plutôt qu'un identifiant, dans l'historique des soirées — et
   * l'adresse de son espace, pour relire la soirée.
   */
  const espaceDe = (spaceId: string) => {
    const account = deps.auth.byId(spaceId)
    return account ? { nom: account.name, slug: account.slug } : null
  }

  /**
   * Sa propre page : le détail du profil, son quiz du jour, sa collection de
   * prix — ceux qu'il a, et ceux qui l'attendent — et ses écussons de savoir,
   * tous les modes de jeu ensemble (`detail.categories`).
   */
  const detailDe = async (me: ProfileRec) => {
    // Ses sentiers, ses duels et ses confettis de campagne, d'une lecture que
    // toute la page partage, partie avec la nuit, dont elle ne dépend pas :
    // ses maîtres (ses fonds, ses thèmes), son solde, ses portraits et ses
    // bordures relisaient ses sentiers quatre fois et ses duels deux. Chacun
    // dit sa panne là où il la lit : attendue plus tard, elle passerait d'ici
    // là pour une promesse que personne n'attend (le filet de `index.ts`).
    const campagne = deps.campagne.duProfil(me.id)
    const paliers = campagne.then(c => c.paliers)
    for (const lecture of [campagne, paliers]) lecture.catch(() => {})
    // La nuit d'abord : `carriereDe` clôt la veille — le podium se crédite,
    // le laurier passe au vainqueur. Lu avant elle, le profil du vainqueur
    // n'avait, à sa première visite du jour, ni « Vainqueur du quiz du jour
    // d'hier » ni l'expérience du podium ; rechargée, la page les avait.
    const jour = await deps.jour.carriereDe(me.id)
    const rec = (await profiles.byId(me.id)) ?? me
    const detail = await profiles.toDetail(rec, espaceDe, deps.archives, paliers)
    const fois = new Map(detail.vitrine.map(b => [b.key, b.fois]))
    // Ses soirées viennent d'être relues : la boutique compte ses confettis
    // dessus. Une base qui se tait ôte la boutique, pas la page.
    // Ses sentiers ouvrent ses portraits et ses titres de maître : une base
    // qui se tait les ôte, pas la page.
    const [lue, sentiers, duels, vusDeLaLoge] = await Promise.all([
      profiles.boutiqueEtDons(rec, jourDe(deps.maintenant()), { soirees: detail.soirees, campagne }).catch(e => {
        console.error('[profil] boutique illisible :', e)
        return undefined
      }),
      paliers.catch(e => {
        console.error('[profil] sentiers illisibles :', e)
        return undefined
      }),
      // Ses bordures de ligue, que la loge propose : une base qui se tait les ôte, pas la page.
      campagne.then(
        c => c.duels,
        e => {
          console.error('[profil] duels illisibles :', e)
          return undefined
        },
      ),
      // Ce qu'il a déjà vu dans sa loge : une base qui se tait ôte la pastille, pas la page.
      profiles.vusDeLaLoge(rec.id).catch(e => {
        console.error('[profil] loge illisible :', e)
        return undefined
      }),
    ])
    // Sa boutique vient de relire ce qui fait grandir ses compagnons : ce
    // qu'il porte et ses formes se relisent après elle — une forme atteinte
    // à l'instant se voit dès cette page.
    const compagnons = profiles.compagnonsOf(rec.id)
    const collectionneur = deps.collectionneurs?.resume(rec.id)
    const boutique = lue?.boutique
    // Les affiches en cours dont il n'a pas encore ouvert la page, lues dans le même lot que sa boutique — rien de plus
    // à lire : le « Nouveau » du gros bouton de leur page, sur son profil (les collectionneurs, le 9 novembre 2026).
    const affiches = lue ? profiles.affichesDAccueil(lue.affiches) : []
    return {
      ...detail,
      legendaire: profiles.legendairePorte(rec),
      ...(compagnons.length > 0 && { compagnons }),
      ...(collectionneur && { collectionneur }),
      ...(affiches.length > 0 && { affiches }),
      jour,
      prix: CATALOGUE_DES_PRIX.map(p => ({ ...p, fois: fois.get(p.key) ?? 0 })),
      ecussons: ecussonsDe(detail.categories),
      ...(boutique && { boutique }),
      ...(sentiers && { sentiers }),
      ...(duels && { bordures: duels.bordures, victoiresAuDe: duels.victoiresAuDe }),
      // Ses motifs de bordure : ses achats et ses coffres, de mémoire ; ce que ses duels ouvrent, de la lecture d'au-dessus.
      motifs: profiles.motifsTenusDe(rec, duels),
      // Ses tenues, toujours dites, vides comprises : de sa fiche, sans rien lire de plus.
      tenues: profiles.tenuesDe(rec),
      ...(vusDeLaLoge !== undefined && { vusDeLaLoge }),
    }
  }

  /**
   * L'accueil (`ProfilDAccueil`) : l'en-tête, sa carrière au quiz du jour,
   * son solde et ses sentiers, lus ensemble — un aller-retour, quand le
   * détail en faisait quatre ou cinq l'un après l'autre ; son musée, de la
   * mémoire du Cabinet, sans rien de plus. La nuit d'abord,
   * comme le détail : le podium d'hier dans le niveau, le laurier sur le
   * prénom.
   */
  const accueilDe = async (me: ProfileRec, sphinxOuvert = false, anneeOuverte = false): Promise<ProfilDAccueil> => {
    const aujourdhui = jourDe(deps.maintenant())
    await deps.jour.clorePasses(aujourdhui)
    const rec = (await profiles.byId(me.id)) ?? me
    // À l'horloge des magasins, qui datent leurs relectures : les tests l'avancent.
    const depuis = deps.maintenant() - ANNONCE_MS
    // Un lot par magasin, partis de front — sa boutique avec ses soirées et ses vies achetées, le quiz du jour, la
    // campagne —, et chacun passe à l'autre ce qu'il a lu pour lui : treize allers-retours jusqu'au 2 novembre 2026, et
    // un quatorzième derrière (`profil-charge.test.ts`). Chacun coûte au serveur dix à vingt millisecondes de
    // processeur au dixième de cœur de l'hébergeur.
    const achats = profiles.achatsDeLAccueil(rec)
    const duJour = deps.jour.accueilDe(rec.id, depuis)
    const deLaCampagne = deps.campagne.accueilDe(rec.id, depuis, achats.then(a => a.viesAchetees))
    // Les Divins descendus, que l'annonce de leur première descente lit : de mémoire, ou relus de front avec le reste
    // (au plus toutes les dix minutes), jamais derrière. Ce qui y tomberait n'ôte que l'annonce, plus bas.
    if (deps.sphinx) void profiles.divinsDescendus().catch(() => {})
    const [jour, lue, campagne, defi, duels, mercis, maitres] = await Promise.all([
      duJour.carriere,
      // Une base qui se tait ôte le solde, pas la page. Les dons de
      // l'administrateur viennent avec lui, dans la même lecture : l'accueil
      // les annonce sans un aller-retour de plus.
      profiles.boutiqueEtDons(rec, aujourdhui, { achats, campagne: deLaCampagne.campagne, justesDuJour: duJour.justes }).catch(e => {
        console.error('[profil] boutique illisible :', e)
        return undefined
      }),
      // Et les sentiers : le bouton de la campagne retrouve sa phrase de toujours.
      deLaCampagne.sentiers.catch(e => {
        console.error('[profil] sentiers illisibles :', e)
        return undefined
      }),
      // Et le défi de la semaine, pour sa ligne sous celle du quiz du jour : une base qui s'en tait n'ôte que lui.
      deLaCampagne.defi.catch(e => {
        console.error('[profil] défi de l’accueil illisible :', e)
        return undefined
      }),
      // Et les duels : leur bouton dit sa ligue — ou qui le défie.
      deLaCampagne.duels.catch(e => {
        console.error('[profil] duels illisibles :', e)
        return undefined
      }),
      // Et les questions qu'il a signalées dont sa remarque a servi : un merci, en même temps que le reste.
      Promise.all([duJour.mercis, deLaCampagne.mercis]).then(
        ([duJour, deCampagne]) => [...duJour, ...deCampagne],
        e => {
          console.error('[profil] mercis illisibles :', e)
          return []
        },
      ),
      // Et ses maîtres, tirés de ses sentiers déjà lus : le puits du Sphinx se descelle sur douze.
      deLaCampagne.maitres,
    ])
    const boutique = lue?.boutique
    // Ce que l'administrateur a fait pour lui : ses dons, son prénom changé, ses
    // signalements qui ont servi, ses annonces à tous — dits une fois, son
    // téléphone retient le reste.
    const annonces = profiles.annoncesDe(rec, lue?.dons ?? [], Date.now(), mercis, lue?.aTous ?? [], lue?.cadeaux ?? [])
    // Et la phrase retrouvée par tous, jusqu'à ce qu'il la touche — celles qu'il a touchées lues dans le même lot ; de la
    // mémoire du Sphinx, sans un aller-retour de plus. Ce qui y tomberait n'ôte qu'elle.
    if (lue && deps.sphinx && sphinxOuvert) {
      try {
        annonces.unshift(...deps.sphinx.sphinx.annoncesDeLAccueil(new Set(lue.phrasesAnnoncees), deps.maintenant(), ANNONCE_MS))
      } catch (e) {
        console.error('[profil] phrases retrouvées de l’accueil illisibles :', e)
      }
    }
    // Et les affiches des nouveautés dont il n'a pas encore ouvert la page, lues dans le même lot.
    const affiches = profiles.affichesDAccueil(lue?.affiches ?? [])
    // Et sa traversée, de la mémoire du Cabinet — une traversée qu'il n'a pas encore lue ne dit rien. Ce qui y tomberait n'ôte
    // qu'elle. Le magasin la rend, la vue se bâtit ici, comme la page du Cabinet se bâtit dans sa route.
    let cabinet: CabinetDAccueil | null = null
    try {
      const traversee = deps.cabinet?.accueil(rec.id)
      cabinet = traversee ? accueilDuCabinet(traversee) : null
    } catch (e) {
      console.error('[profil] traversée de l’accueil illisible :', e)
    }
    // Le puits du Sphinx, de la mémoire aussi. Et ses sentiers étant lus de toute façon, celui qui tient ses douze maîtres le
    // descelle pour tous (`descellerLePuits` : un puits déjà ouvert ne lit ni n'écrit rien). L'accueil ne tombe jamais pour ça.
    let puits: Partial<PuitsDAccueil> | null = null
    if (deps.puits?.ici) {
      puits = deps.puits.puits.accueil(rec.id) ?? {}
      try {
        if (maitres !== null) await descellerLePuits(deps.puits, rec.id, maitres)
      } catch (e) {
        console.error('[profil] descellement du puits impossible :', e)
      }
      // Et le descellement s'annonce, une fois, à qui le puits s'ouvre : après `descellerLePuits`, pour que celui qui vient de
      // le desceller lise sa phrase à lui tout de suite. De mémoire, sans un aller-retour de plus ; ce qui tomberait n'ôte qu'elle.
      try {
        // Sans la lecture de ses annonces déjà vues (une base qui se tait), rien : elle reviendrait à chaque accueil.
        const annonce = lue ? await annonceDuPuits({ ...deps.puits, profiles }, rec, new Set(lue.phrasesAnnoncees), deps.maintenant()) : null
        if (annonce) annonces.unshift(annonce)
      } catch (e) {
        console.error('[profil] annonce du puits illisible :', e)
      }
    }
    // Et la première descente d'un Divin, une fois — à tous, le Sphinx ouvert ou non : un Divin descendu se voit dans la
    // collection de chacun (le 6 décembre 2026). Une seule à la fois, et pas sur un autre bandeau — une phrase retrouvée,
    // le puits descellé — : l'un sur l'autre, ils faisaient défiler l'accueil ; elle attend un accueil sans eux — celui
    // d'après le puits, celui d'après la phrase touchée (elle reste jusque-là). Sans la
    // lecture de ses annonces déjà vues, rien : elle reviendrait à chaque accueil. Ce qui y tomberait n'ôte qu'elle.
    if (lue && deps.sphinx && !annonces.some(a => a.sorte === 'phrase' || a.sorte === 'puits')) {
      try {
        annonces.unshift(...(await deps.sphinx.sphinx.annoncesDesDescentes(rec.id, new Set(lue.phrasesAnnoncees), deps.maintenant(), ANNONCE_MS)))
      } catch (e) {
        console.error('[profil] descentes de l’accueil illisibles :', e)
      }
    }
    // Et son année, tant qu'il ne l'a pas ouverte, là où sa page s'ouvre à lui : de mémoire — ce qu'il a déjà ouvert vient
    // du même lot que ses phrases annoncées —, sans un aller-retour de plus. Jamais sur un autre bandeau — une phrase
    // retrouvée, le puits descellé, une descente — : elle revient à un accueil sans eux.
    if (lue && deps.annee && anneeOuverte && !annonces.some(a => a.sorte === 'phrase' || a.sorte === 'puits' || a.sorte === 'divin')) {
      const annonce = annonceDeLAnnee(deps.annee.anneeDuJour(), new Set(lue.phrasesAnnoncees), true)
      if (annonce) annonces.unshift(annonce)
    }
    // Le Grand Prix du jour, s'il y en a un : de la mémoire les jours où rien ne court, son bilan gardé un instant sinon.
    // Ce qui y tomberait n'ôte que lui.
    const grandPrix = await (deps.grandPrix?.accueilDe(rec.id) ?? Promise.resolve(null)).catch(e => {
      console.error('[profil] Grand Prix de l’accueil illisible :', e)
      return null
    })
    // Et l'Invasion, dans ses jours, de la mémoire seule — son point d'or compris (`pointDeMemoire`). Ce qui y tomberait n'ôte qu'elle.
    let invasion: InvasionEnVue | null = null
    try {
      invasion = deps.invasion?.enVuePour(rec.id) ?? null
    } catch (e) {
      console.error('[profil] Invasion de l’accueil illisible :', e)
    }
    // La fête du jour, et son timbre de l'année : de la mémoire de ses récompenses, comme le quiz du jour dit la sienne.
    const periode = periodeDu(aujourdhui)
    const fete = periode && {
      cle: periode.saison.key,
      timbre: profiles.recompensesOf(rec.id).has(cleDuTimbre(periode.saison.key, millesimeDe(periode.fin))),
    }
    return {
      ...profiles.toPublic(rec),
      jour,
      aujourdhui,
      ...(boutique && { boutique }),
      ...(campagne && { campagne }),
      ...(defi && { defi }),
      ...(duels && { duels }),
      ...(cabinet && { cabinet }),
      ...(puits && { puits }),
      ...(fete && { fete }),
      ...(annonces.length > 0 && { annonces }),
      ...(affiches.length > 0 && { affiches }),
      ...(grandPrix && { grandPrix }),
      ...(invasion && { invasion }),
    }
  }

  /** Le profil connecté derrière le cookie, ou null. */
  const current = async (req: express.Request) => {
    const token = readPlayerToken(req.header('cookie'))
    return token ? profiles.bySession(token) : null
  }

  const openSession = async (req: express.Request, res: express.Response, profileId: string) => {
    const token = await profiles.createSession(profileId, req.header('user-agent') ?? '')
    setPlayerCookie(res, token, deps.online)
    return token
  }

  /**
   * L'espace qu'anime ce profil, s'il en tient un — et la session d'animateur
   * qui va avec.
   *
   * C'est ici que les deux identités se rejoignent : on se connecte avec son
   * profil, et si un espace lui est rattaché, la console s'ouvre sans
   * redemander quoi que ce soit. Le compte garde son propre mot de passe pour
   * qui préfère l'ancienne porte, mais plus personne n'est obligé d'en tenir
   * deux en tête.
   *
   * Un compte fermé ne rouvre rien : le rattachement ne contourne aucun des
   * garde-fous de `/api/auth/login`.
   */
  const ouvrirConsole = async (req: express.Request, res: express.Response, profileId: string) => {
    const espace = deps.auth.byProfile(profileId)
    if (!espace || espace.disabledAt) return null
    // La session retient le profil qui l'a ouverte : c'est lui, et lui seul,
    // qui pourra la refermer (voir `refermerConsoles` et la déconnexion).
    const jeton = await deps.auth.createSession(espace.id, req.header('user-agent') ?? '', profileId)
    setSessionCookie(res, jeton, deps.online)
    await deps.auth.touchLogin(espace.id)
    return { espace: deps.auth.publicSpace(espace), jeton }
  }

  /** La console ouverte dans ce navigateur-ci, s'il en porte une. */
  const consoleIci = (req: express.Request) => {
    const jeton = readSessionToken(req.header('cookie'))
    return jeton ? deps.auth.resolveSession(jeton) : null
  }

  /**
   * Un secret du profil vient de changer : les consoles qu'il avait ouvertes
   * se referment, sur tous les appareils.
   *
   * Qui avait appris le mot de passe d'un profil rattaché — celui de
   * l'administrateur, peut-être — s'en était ouvert une pour trente jours, et
   * la gardait : changer le mot de passe ne fermait que les sessions de
   * joueur. Celles qu'on a ouvertes avec le mot de passe du compte, elles, ne
   * bougent pas (voir `revokeProfileSessions`).
   *
   * Celle de ce navigateur-ci, si c'est ce profil qui l'avait ouverte, se
   * rouvre aussitôt : on vient d'y prouver qui l'on est.
   */
  const refermerConsoles = async (req: express.Request, res: express.Response, profileId: string) => {
    const ici = consoleIci(req)?.session.profileId === profileId
    await deps.auth.revokeProfileSessions(profileId)
    if (ici) await ouvrirConsole(req, res, profileId)
  }

  /** Ce que rend une connexion de joueur : son profil, et son espace s'il en anime un. */
  const identite = async (req: express.Request, res: express.Response, profile: ProfileRec) => ({
    profile: profiles.toPublic(profile),
    espace: (await ouvrirConsole(req, res, profile.id))?.espace ?? null,
  })

  app.post(
    '/api/joueur/inscription',
    small,
    wrap(async (req, res) => {
      noStore(res)
      if (!inscriptions.take(clientIp(req))) {
        return res.status(429).json({ error: 'Trop d’inscriptions d’un coup — réessaie dans une minute' })
      }
      const problem = passwordProblem(req.body?.password)
      if (problem) return res.status(400).json({ error: problem })
      // Un identifiant déjà pris n'est pas une impasse : on en propose un
      // libre, que la page pose dans le champ d'un geste.
      //
      // Oui, répondre ça confirme qu'un profil porte ce nom. Dans une
      // application de fête où un profil ne contient qu'un pseudo et de
      // l'expérience — aucune adresse, aucune donnée personnelle — le confort
      // d'une invitée qui n'y connaît rien vaut plus que ce secret-là, et la
      // route est déjà limitée par adresse juste au-dessus.
      const voulu = normalizeLogin(req.body?.login)
      if (isValidLogin(voulu) && (await profiles.byLogin(voulu))) {
        const suggestion = await profiles.suggestLogin(voulu)
        return res.status(400).json({
          error: `« ${voulu} » est déjà pris`,
          ...(suggestion && { suggestion }),
        })
      }
      const { profile, recovery } = await profiles.register({
        login: req.body?.login,
        password: req.body.password,
        name: req.body?.name,
        avatar: req.body?.avatar,
        // L'écran où il naît, que la page des joueurs du QG compte (`shared/origines.ts`) : relu, jamais cru tel quel.
        origine: req.body?.origine,
      })
      await openSession(req, res, profile.id)
      // Le code de secours ne repassera jamais par ici : c'est la seule fois
      // où il existe en clair, et la page doit le dire clairement.
      res.status(201).json({ ...(await identite(req, res, profile)), recovery })
    }),
  )

  app.post(
    '/api/joueur/connexion',
    small,
    wrap(async (req, res) => {
      noStore(res)
      // Normalisé comme la base le lit, tronqué à 32 caractères compris :
      // sinon « identifiant…x » visait le même profil sous une clé de verrou
      // toute neuve, et chaque lettre ajoutée rouvrait cinq essais.
      const login = normalizeLogin(req.body?.login)
      const password = typeof req.body?.password === 'string' ? req.body.password : ''
      const ip = clientIp(req)
      if (!budget.allow(ip, `joueur:${login}`)) {
        return res.status(429).json({ error: 'Trop d’essais — réessaie dans un quart d’heure' })
      }
      const verifie = await profiles.verifier(login, password, await dummyHash())
      if (!verifie) {
        budget.failed(`joueur:${login}`)
        return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' })
      }
      // Le bon mot de passe, sur un profil suspendu : le dire, comme pour un
      // compte en pause. « Incorrect » faisait retaper un mot de passe juste.
      if (verifie.suspendu) {
        budget.abandon(`joueur:${login}`)
        return res.status(403).json({ error: 'Ton profil est suspendu : demande à l’administrateur de le réactiver' })
      }
      budget.succeeded(`joueur:${login}`)
      const found = verifie.profil
      const jeton = await openSession(req, res, found.id)
      await profiles.touchSeen(found.id)
      const console_ = await ouvrirConsole(req, res, found.id)
      // Un changement de mot de passe parti pendant qu'on vérifiait ferme les
      // sessions qu'il connaît — pas celles qu'on ouvre ici, juste après : qui
      // entrait avec l'ancien mot de passe gardait la sienne, console
      // comprise (invariant 16). Le haché a bougé : on les referme.
      if (profiles.cached(found.id)?.passwordHash !== verifie.hachage) {
        await profiles.revokeSession(jeton)
        const ouverte = console_ ? deps.auth.resolveSession(console_.jeton) : null
        if (ouverte) await deps.auth.revokeSession(ouverte.session.id)
        clearPlayerCookie(res)
        if (console_) clearSessionCookie(res)
        return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' })
      }
      res.json({ profile: profiles.toPublic(found), espace: console_?.espace ?? null })
    }),
  )

  app.post(
    '/api/joueur/deconnexion',
    wrap(async (req, res) => {
      const token = readPlayerToken(req.header('cookie'))
      // Le profil AVANT de fermer sa session : c'est lui qui dit si la
      // console ouverte ici est la sienne.
      const me = token ? await profiles.bySession(token).catch(() => null) : null
      if (token) await profiles.revokeSession(token)
      clearPlayerCookie(res)
      // Une seule porte à l'aller, une seule au retour : se déconnecter de
      // son profil referme la console que CE profil avait ouverte. Sinon
      // « ce n'est pas moi », tapé sur un téléphone prêté, laisserait la
      // soirée pilotable par le suivant.
      //
      // On ne touche pas à une console qui n'est pas la sienne : un
      // animateur peut très bien piloter sa soirée depuis ce navigateur tout
      // en y jouant, et ce bouton-là ne doit pas lui éteindre l'écran commun.
      // C'est la session qui dit qui l'a ouverte : on regardait qui tenait
      // l'espace, et la console ouverte avec le mot de passe du compte
      // tombait avec le profil de son animateur.
      const ouverte = consoleIci(req)
      if (ouverte && me && ouverte.session.profileId === me.id) {
        // `AuthStore` révoque par identifiant de session, `ProfileStore` par
        // jeton : les deux conventions se ressemblent assez pour qu'on s'y
        // trompe, et un jeton passé là ne révoque rien, en silence.
        await deps.auth.revokeSession(ouverte.session.id)
        clearSessionCookie(res)
      }
      res.json({ ok: true })
    }),
  )

  // Le profil connecté. Sans cookie, ce n'est pas une erreur : c'est juste un
  // invité anonyme, et la page d'inscription doit pouvoir le demander sans
  // rien afficher de fâcheux.
  app.get(
    '/api/joueur/moi',
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      // `?leger` : ce qu'une page de jeu montre du joueur — prénom, niveau,
      // thème —, sans le détail de sa propre page. Le quiz du jour et la
      // campagne lisaient l'historique, les hauts faits et la boutique (huit
      // allers-retours à la base) pour un thème et un niveau, et n'ouvraient
      // leur partie qu'après. La nuit d'abord, comme le détail : le podium
      // d'hier dans le niveau, le laurier sur le prénom.
      if (req.query.leger !== undefined) {
        if (!me) return res.json({ profile: null })
        await deps.jour.clorePasses(jourDe(deps.maintenant()))
        return res.json({ profile: profiles.toPublic((await profiles.byId(me.id)) ?? me) })
      }
      // Sa propre page a droit au détail : l'étagère à badges et l'historique ;
      // l'accueil (`?accueil`), à son en-tête. L'espace rattaché s'y ajoute :
      // c'est lui qui fait apparaître « Animer ma soirée » sur l'accueil.
      const espace = me ? deps.auth.byProfile(me.id) : undefined
      res.json({
        profile: me ? await (req.query.accueil !== undefined ? accueilDe(me, !!deps.sphinx && !deps.sphinx.ferme(req), !!deps.annee?.ouverte(req)) : detailDe(me)) : null,
        espace: espace && !espace.disabledAt ? deps.auth.publicSpace(espace) : null,
        // La soirée où il joue déjà, en tête de « Ce soir » : un nom, une
        // adresse, rien de plus — et seulement les siennes.
        enCours: me
          ? deps.soireesOuJeJoue(me.id).flatMap(spaceId => {
              const chez = espaceDe(spaceId)
              return chez ? [chez] : []
            })
          : [],
      })
    }),
  )

  // Le compagnon de sa niche et où il en est — sa plus haute forme, ses bonnes
  // réponses données avec lui depuis l'adoption (`compagnonsDe`, relues dans
  // ses journaux), son nom, la forme qu'il montre, les paliers de sa niche et
  // ses ornements —, tous les siens, et leurs
  // métamorphoses qu'il n'a pas encore vues (`neuves`) : la fiche que la
  // niche ouvre au toucher, sur toutes les pages, où il les gère. Pas le
  // profil entier : la page du profil seule lit sa boutique. Sans profil ou
  // sans compagnon, null et rien.
  app.get(
    '/api/joueur/niche',
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.json({ niche: null, compagnons: [], neuves: [] })
      const compagnons = await profiles.compagnonsDe(me)
      // Après la relecture : une niche laissée à la règle suit le plus grand des siens.
      const cle = profiles.compagnonDeLaNiche(me)
      res.json({ niche: compagnons.find(a => a.compagnon === cle) ?? null, compagnons, neuves: await profiles.metamorphosesNeuves(me.id, compagnons) })
    }),
  )

  // Le thème qu'il porte, et rien d'autre : les pages qui ne lisent pas son
  // profil — ses quiz, son compte, le souvenir et le bilan d'une soirée — s'en
  // habillent (`client/src/themeJoueur.ts`). Sans profil, null : un invité,
  // pas une erreur. Ni la nuit du quiz du jour ni le profil entier : la salle
  // qui scanne le QR du souvenir le demande d'un coup, et le profil connecté
  // se lit en mémoire.
  app.get(
    '/api/joueur/theme',
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      // Son camp avec : sous les Deux Bannières, la page se teinte de lui dès le démarrage.
      res.json({ theme: me ? profiles.themePorte(me) : null, camp: me?.camp ?? null })
    }),
  )

  // Ce qu'il a de neuf à porter depuis son dernier passage dans sa loge, compté :
  // la pastille rouge de « Profil », sur les pages qui ne lisent pas son détail —
  // l'accueil, ses quiz, son compte. La règle de la loge (`ceQuIlAPorter`,
  // `nouveautes`), sur ce qu'elle lit du détail et rien d'autre
  // (`ceQueLaLogeLit`) : un compteur lit la règle de ce qu'il compte, jamais
  // une requête à lui — mais refaire toute la page pour une pastille, c'était
  // seize allers-retours vers la base, à chaque accueil. Sans profil, rien :
  // un invité, pas une erreur. Jamais passé par sa loge, tout ce qu'il a se
  // retient vu : la première visite ne crie pas « nouveau » sur tout ce qu'il a.
  app.get(
    '/api/joueur/nouveautes',
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      const rien: NouveautesDeLaLoge = { nouveautes: 0, pieces: {} }
      if (!me) return res.json(rien)
      // La nuit d'abord, comme sa page : le podium d'hier peut lui ouvrir un titre.
      await deps.jour.clorePasses(jourDe(deps.maintenant()))
      const rec = (await profiles.byId(me.id)) ?? me
      // Ce qu'il a vu de sa loge part avec sa boutique, dans le même lot : un aller-retour de moins (le 2 novembre 2026).
      const { lit, vus } = await profiles.ceQueLaLogeLit(rec)
      // La base s'est tue sur ce qu'il a vu : rien de nouveau, plutôt que tout.
      if (vus === undefined) return res.json(rien)
      const a = ceQuIlAPorter(lit)
      if (vus === null) {
        await profiles.retenirLesVusDeLaLoge(me.id, retenirLesVus(a, {}, null))
        return res.json(rien)
      }
      res.json(compteDesNouveautes(nouveautes(a, vus)))
    }),
  )

  // Ce qu'il vient de voir dans sa loge : la page calcule ce qu'elle retient
  // (`retenirLesVus`), le serveur le garde pour tous ses appareils — regardé
  // sur l'ordinateur, rien ne se redit nouveau sur le téléphone.
  app.put(
    '/api/joueur/vus',
    moyen,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const vus = lireLesVus(req.body?.vus)
      if (!vus) throw new Error('Rien à retenir : recharge la page.')
      await profiles.retenirLesVusDeLaLoge(me.id, vus)
      res.json({ ok: true })
    }),
  )

  // Sa réponse à la question d'une annonce de l'administrateur (`shared/annonces.ts`) :
  // `{ reponse }` — l'indice d'un choix, une note de 1 à 5, ou quelques mots —, une seule par
  // profil. La récompense est écrite avec elle. 404 : l'accueil ne la dit plus ; 409 : close,
  // ou déjà répondu.
  app.post(
    '/api/joueur/annonces/:id/reponse',
    moyen,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const rendu = await profiles.repondreALAnnonce(me, String(req.params.id), req.body?.reponse)
      if (rendu.etat === 'introuvable') return res.status(404).json({ error: 'Cette question n’existe plus' })
      if (rendu.etat === 'fermee') return res.status(409).json({ error: 'Cette question est close : merci quand même' })
      if (rendu.etat !== 'ok') return res.status(409).json({ error: 'Tu as déjà répondu : merci !' })
      res.json(rendu.accuse)
    }),
  )

  // « Plus tard », sous l'affiche d'une nouveauté (`shared/affiches.ts`) : elle se range pour lui, sur tous ses
  // appareils ; la pastille « Nouveau » de son bouton reste jusqu'à sa visite. Refait, rien ne change. 404 : elle
  // n'existe pas — retirée, elle existe encore, et se range quand même.
  app.post(
    '/api/joueur/affiches/:id/ranger',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      if (!(await profiles.rangerLAffiche(me.id, String(req.params.id)))) return res.status(404).json({ error: 'Cette affiche n’existe plus' })
      res.json({})
    }),
  )

  // Sa propre carte, depuis sa page : la seule vitrine de ses cosmétiques
  // (titre, vitrine, écussons, fond) ne s'ouvrait qu'en soirée, sur son nom —
  // il composait sa carte sans jamais la voir. La même que la salle verra,
  // sans « ce soir » : il n'est dans aucune soirée ici.
  app.get(
    '/api/joueur/carte',
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const carte: CarteDeJoueur = {
        nom: me.name,
        avatar: profiles.avatarPorte(me),
        ...distinctions(profiles.apparenceDe(me)),
        ...(await carteDuProfil(profiles, deps.jour, me)),
      }
      res.json(carte)
    }),
  )

  // La carte d'un autre profil, en touchant son nom hors d'une soirée — le
  // classement du jour (tout le serveur, comme le classement : l'arbitrage du
  // 27 septembre 2026), d'un défi, des duels, ses amis, une recherche, les
  // joueurs croisés. La carte entière de tout profil, sauf d'un masqué, que
  // ces listes ne montrent plus aux autres ; qui regarde a un profil, comme
  // pour les lire. La même carte qu'en soirée, sans « ce soir ». Elle ne
  // s'ouvrait qu'à qui avait joué au quiz du jour ou en duel, ou aux amis
  // réciproques, et une carte réduite tenait sa place ailleurs — « vide avec
  // juste défier / retirer » : le souhait du propriétaire du 11 octobre 2026
  // l'ouvre en entier. La recherche par prénom trouvait déjà tout profil non
  // masqué : son identifiant ne cachait rien de plus.
  app.get(
    '/api/joueur/carte/:id',
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const autre = await profiles.byId(String(req.params.id))
      if (!autre || (autre.id !== me.id && deps.jour.estMasque(autre.id))) return res.status(404).json({ error: 'Carte introuvable' })
      const carte: CarteDeJoueur = {
        nom: autre.name,
        avatar: profiles.avatarPorte(autre),
        ...distinctions(profiles.apparenceDe(autre)),
        ...(await carteDuProfil(profiles, deps.jour, autre)),
      }
      res.json(carte)
    }),
  )

  /**
   * Ouvre la console de l'espace rattaché, depuis une session de joueur.
   *
   * La session d'animateur dure trente jours, celle du joueur un an : celui
   * qui revient six mois plus tard est toujours reconnu comme joueur et ne
   * l'est plus comme animateur. Ce bouton-là rouvre la porte sans rien
   * redemander — c'est la même personne, et elle l'a déjà prouvé.
   */
  app.post(
    '/api/joueur/console',
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const ouverte = await ouvrirConsole(req, res, me.id)
      if (!ouverte) return res.status(403).json({ error: 'Aucune soirée à animer avec ce profil' })
      res.json({ espace: ouverte.espace })
    }),
  )

  /**
   * L'espace du profil — créé la première fois, sans rien demander de plus
   * — et sa console ouverte sur ce navigateur. Plus de compte d'animateur à
   * obtenir : qui a un profil peut animer, et ses quiz vivent dans son
   * espace. Il garde son identifiant pour toujours (invariant 16). Rend
   * null après avoir répondu, sur un refus.
   */
  const espaceDuProfil = async (req: express.Request, res: express.Response) => {
    const me = await current(req)
    if (!me) {
      res.status(401).json({ error: 'Connecte-toi à ton profil pour animer' })
      return null
    }
    const deja = deps.auth.byProfile(me.id)
    if (deja?.disabledAt) {
      res.status(403).json({ error: 'Ton salon est en pause — demande à l’administrateur' })
      return null
    }
    if (!deja && !espacesCrees.take(clientIp(req))) {
      res.status(429).json({ error: 'Trop de salons ouverts depuis ce réseau — réessaie dans un moment' })
      return null
    }
    const espace = deja ?? (await deps.auth.creerEspaceDuProfil(me))
    const ouverte = await ouvrirConsole(req, res, me.id)
    if (!ouverte) {
      res.status(403).json({ error: 'Ton salon est en pause — demande à l’administrateur' })
      return null
    }
    return { id: espace.id, espace: ouverte.espace, nouveau: !deja }
  }

  /** Préparer sa soirée — ses quiz, son programme — sans encore ouvrir le salon ni tirer son code. */
  app.post(
    '/api/joueur/espace',
    wrap(async (req, res) => {
      noStore(res)
      const pret = await espaceDuProfil(req, res)
      if (pret) res.json({ espace: pret.espace, nouveau: pret.nouveau })
    }),
  )

  /**
   * « Ouvrir le salon » : l'espace, sa console, et le code du salon — le même
   * tant qu'il vaut. Avec les équipes préparées en le créant, s'il y en a :
   * elles y sont avant le premier invité.
   */
  app.post(
    '/api/joueur/salon',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const pret = await espaceDuProfil(req, res)
      if (!pret) return
      // Ouvert d'ici, le salon s'enregistre seul après son programme.
      const code = await deps.ouvrirSalon(pret.id, { auto: true, commencer: true, equipes: lireEquipesPreparees(req.body?.equipes) })
      res.json({ espace: pret.espace, code, nouveau: pret.nouveau })
    }),
  )

  app.put(
    '/api/joueur/moi',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      // Le légendaire se choisit ici comme l'emoji : l'un ôte l'autre, et
      // celui qu'on n'a pas débloqué est refusé en clair.
      const updated = await profiles.update(me.id, {
        name: req.body?.name,
        avatar: req.body?.avatar,
        finition: req.body?.finition,
        legendaire: req.body?.legendaire,
        titre: req.body?.titre,
        vitrine: req.body?.vitrine,
        fond: req.body?.fond,
        theme: req.body?.theme,
        gerbe: req.body?.gerbe,
        eclat: req.body?.eclat,
        eclatDeReserve: req.body?.eclatDeReserve,
        matiereDeReserve: req.body?.matiereDeReserve,
        bordure: req.body?.bordure,
        motif: req.body?.motif,
        niche: req.body?.niche,
        sceau: req.body?.sceau,
        plaque: req.body?.plaque,
        camp: req.body?.camp,
        rotation: req.body?.rotation,
        tenue: req.body?.tenue,
      })
      // Sa finition et son légendaire se lisent en mémoire à chaque
      // instantané, mais rien ne le renvoyait : c'était la veille suivante
      // de n'importe qui, et une veille ne repart plus aux téléphones.
      deps.profilChange(updated.id)
      // Ses tenues avec : celle qu'il réglait a pu suivre ce qu'il porte (`tenue`), et la page les tient.
      res.json({ profile: profiles.toPublic(updated), tenues: profiles.tenuesDe(updated) })
    }),
  )

  // Ses tenues (`shared/tenues.ts`, le 26 novembre 2026) : une tenue de plus,
  // de ce qu'il porte, la renommer, la retirer. Chaque réponse rend la liste
  // entière ; porter une tenue passe par `PUT /api/joueur/moi`, comme tout
  // essai de la loge — et celle qu'il réglait suit ce qu'il porte (`tenue`).
  app.post(
    '/api/joueur/tenues',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      res.json({ tenues: await profiles.garderUneTenue(me.id, req.body?.nom) })
    }),
  )
  app.put(
    '/api/joueur/tenues/:id',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      res.json({ tenues: await profiles.renommerUneTenue(me.id, req.params.id, req.body?.nom) })
    }),
  )
  app.delete(
    '/api/joueur/tenues/:id',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      res.json({ tenues: await profiles.retirerUneTenue(me.id, req.params.id) })
    }),
  )

  /**
   * Acheter un thème, en confettis — et le porter aussitôt, ou le garder
   * pour plus tard (`porter: false`). Sans le drapeau, une page d'avant
   * achète et porte, comme avant. La réponse rend la boutique à jour : le
   * solde qu'elle montre est celui que le serveur a compté, pas une
   * soustraction faite dans la page.
   */
  app.post(
    '/api/joueur/themes',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const jour = jourDe(deps.maintenant())
      const achete = await profiles.acheterTheme(me.id, req.body?.theme, jour, { porter: req.body?.porter !== false })
      res.json({ profile: profiles.toPublic(achete), boutique: await profiles.boutiqueDe(achete, jour) })
    }),
  )

  /**
   * Adopter un compagnon, en confettis, à sa première forme : il s'installe
   * dans sa niche, ou attend son tour (`installer: false`). Il ne devient
   * jamais son avatar d'ici : le `porter` d'une page d'avant ne fait plus
   * rien — la salle ne voit donc rien changer.
   */
  app.post(
    '/api/joueur/compagnons',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const jour = jourDe(deps.maintenant())
      const achete = await profiles.acheterCompagnon(me.id, req.body?.compagnon, jour, { installer: req.body?.installer !== false })
      res.json({ profile: profiles.toPublic(achete), boutique: await profiles.boutiqueDe(achete, jour) })
    }),
  )

  /**
   * Ce qu'il règle d'un de ses compagnons, depuis sa niche : son nom (`nom`,
   * vide pour l'ôter), la forme qu'il y montre (`montree`, un rang atteint,
   * ou 4 pour sa métamorphose ; null, sa plus haute), ses ornements
   * (`ornements`, `{ guirlande: 'cache' }` : un style par ornement gagné,
   * fondu dans ce qu'il avait réglé). Rien de cela ne part à la salle : ce
   * qu'il porte n'a pas bougé, et sa carte, qui montre le compagnon de sa
   * niche et son nom, se lit quand on l'ouvre.
   */
  app.put(
    '/api/joueur/compagnons/:cle',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const regle = await profiles.reglerCompagnon(me.id, req.params.cle, { nom: req.body?.nom, montree: req.body?.montree, ornements: req.body?.ornements })
      res.json({ profile: profiles.toPublic(regle) })
    }),
  )

  /**
   * Acheter un fond des savoirs, en confettis — et le porter aussitôt
   * derrière sa carte, ou le garder pour plus tard (`porter: false`), comme
   * un thème. Le fond ne part pas à la salle : il se lit à l'ouverture de sa
   * carte.
   */
  app.post(
    '/api/joueur/fonds',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const jour = jourDe(deps.maintenant())
      const achete = await profiles.acheterFond(me.id, req.body?.fond, jour, { porter: req.body?.porter !== false })
      const [boutique, fonds] = await Promise.all([profiles.boutiqueDe(achete, jour), profiles.fondsAJour(achete)])
      res.json({ profile: profiles.toPublic(achete), boutique, ...fonds })
    }),
  )

  // Un motif de bordure (`shared/motifs.ts`, le 26 novembre 2026), comme un fond : acheté, porté d'office — sauf `porter: false`.
  app.post(
    '/api/joueur/motifs',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const jour = jourDe(deps.maintenant())
      const achete = await profiles.acheterMotif(me.id, req.body?.motif, jour, { porter: req.body?.porter !== false })
      const [boutique, motifs] = await Promise.all([profiles.boutiqueDe(achete, jour), profiles.motifsAJour(achete)])
      res.json({ profile: profiles.toPublic(achete), boutique, ...motifs })
    }),
  )

  /**
   * Acheter un Éclat (`PRIX_D_UN_ECLAT`, le rayon des objets de la boutique) :
   * il attend en réserve dans sa loge, pièce « Avatar », qui le dépense sur
   * l'avatar de son choix (`eclatDeReserve`). Rend la réserve et le solde.
   */
  app.post(
    '/api/joueur/eclat',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const jour = jourDe(deps.maintenant())
      const enReserve = await profiles.acheterUnEclat(me.id, jour)
      res.json({ enReserve, confettis: (await profiles.boutiqueDe(me, jour)).confettis })
    }),
  )

  /**
   * « Mon envie » : poser l'article de la boutique pour lequel il économise
   * (`{ envie: { sorte, cle } }`, `shared/envie.ts`), ou la retirer
   * (`{ envie: null }`). Une à la fois : la nouvelle remplace l'ancienne.
   * Rend celle qu'il a retenue ; sa boutique la relit ensuite à chaque
   * affichage, tant qu'elle tient (`BoutiqueDuProfil.envie`). Ni un achat ni
   * une porte de la boutique : elle ne dépense rien.
   */
  app.put(
    '/api/joueur/envie',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const envoyee: unknown = req.body?.envie
      const envie = envoyee === null ? null : lireEnvie(envoyee)
      // Seul un `null` écrit en toutes lettres la retire : lu comme lui, un corps sans le champ — une page qui
      // l'oublierait — effacerait son envie sans un mot. Ce qui n'en a pas la forme se refuse comme l'article inconnu.
      if (envoyee !== null && !envie) throw new Error('Cet article ne se vend pas à la boutique : choisis-en un autre.')
      res.json({ envie: await profiles.poserEnvie(me.id, envie, jourDe(deps.maintenant())) })
    }),
  )

  /**
   * Changer son mot de passe : il faut prouver qu'on connaît l'actuel — ou
   * donner son code de secours, pour qui l'a oublié.
   *
   * La session seule suffisait. Elle dure un an, et un téléphone se prête en
   * soirée : le temps de choisir un prénom, l'emprunteur fixait un mot de
   * passe à lui et fermait toutes les autres sessions. Le profil était perdu
   * pour de bon — et avec lui la console de l'espace qu'il anime, celle de
   * l'administrateur si c'est la sienne.
   */
  app.post(
    '/api/joueur/mot-de-passe',
    small,
    wrap(async (req, res) => {
      noStore(res)
      const me = await current(req)
      if (!me) return res.status(401).json({ error: 'Connexion requise' })
      const actuel = typeof req.body?.current === 'string' ? req.body.current : ''
      const code = typeof req.body?.code === 'string' ? req.body.code : ''
      // Un verrou par secret visé, quelle que soit la porte : le mot de passe
      // actuel compte avec la connexion au profil, le code de secours avec
      // « mot de passe oublié ». Tout se comptait sous la clé du mot de passe :
      // le code gagnait cinq essais de plus en changeant de porte, et cinq
      // codes faux fermaient la connexion à qui tapait le bon mot de passe.
      const cle = code && !actuel ? `secours:${me.login}` : `joueur:${me.login}`
      if (!budget.allow(clientIp(req), cle)) {
        return res.status(429).json({ error: 'Trop d’essais — réessaie dans un quart d’heure' })
      }
      const problem = passwordProblem(req.body?.next)
      if (problem) {
        budget.abandon(cle)
        return res.status(400).json({ error: problem })
      }
      // Rien à vérifier n'est pas un essai : une page qui n'envoie pas encore
      // le mot de passe actuel ne doit pas fermer le profil à son porteur.
      // 400 et jamais 401 : la page lirait un 401 comme une session perdue.
      if (!actuel && !code) {
        budget.abandon(cle)
        return res.status(400).json({ error: 'Tape ton mot de passe actuel — ou ton code de secours' })
      }
      // Un seul secret vérifié par essai, comparé comme à la connexion : un
      // haché scrypt, lu en temps constant.
      if (actuel) {
        if (!(await verifyPassword(actuel, me.passwordHash))) {
          budget.failed(cle)
          return res.status(400).json({ error: 'Mot de passe actuel incorrect — retape-le, ou donne ton code de secours' })
        }
        budget.succeeded(cle)
        await profiles.setPassword(me.id, req.body.next)
        await profiles.revokeAll(me.id)
        await openSession(req, res, me.id)
        await refermerConsoles(req, res, me.id)
        return res.json({ ok: true })
      }
      // Le code de secours se consomme, comme par la porte « mot de passe
      // oublié » : on en rend un neuf. Il ferme aussi les autres sessions.
      const recovery = await profiles.useRecovery(me.login, code, req.body.next, await dummyHash())
      if (!recovery) {
        budget.failed(cle)
        return res.status(400).json({ error: 'Code de secours incorrect — vérifie-le, ou donne ton mot de passe actuel' })
      }
      budget.succeeded(cle)
      await openSession(req, res, me.id)
      await refermerConsoles(req, res, me.id)
      res.json({ ok: true, recovery })
    }),
  )

  // Le code de secours : la seule porte de retour, faute d'adresse e-mail.
  // Il se consomme, et on en rend un neuf — sinon un code recopié une fois
  // resterait bon pour toujours.
  app.post(
    '/api/joueur/secours',
    small,
    wrap(async (req, res) => {
      noStore(res)
      // Même normalisation que la base, pour la même raison qu'à la connexion.
      const login = normalizeLogin(req.body?.login)
      const ip = clientIp(req)
      if (!budget.allow(ip, `secours:${login}`)) {
        return res.status(429).json({ error: 'Trop d’essais — réessaie dans un quart d’heure' })
      }
      const problem = passwordProblem(req.body?.password)
      if (problem) {
        budget.abandon(`secours:${login}`)
        return res.status(400).json({ error: problem })
      }
      const recovery = await profiles.useRecovery(login, req.body?.code, req.body.password, await dummyHash())
      if (!recovery) {
        budget.failed(`secours:${login}`)
        return res.status(400).json({ error: 'Identifiant ou code de secours incorrect' })
      }
      budget.succeeded(`secours:${login}`)
      const found = await profiles.byLogin(login)
      if (!found) return res.json({ recovery, profile: null, espace: null })
      // Les consoles que ce profil avait ouvertes tombent, comme au
      // changement de mot de passe ; celle de qui vient de s'en servir se
      // rouvre juste en dessous.
      await deps.auth.revokeProfileSessions(found.id)
      await openSession(req, res, found.id)
      // Le code de secours rouvre la console aussi. C'est assumé : il n'y a
      // pas d'adresse e-mail dans cette application, donc pas d'autre porte
      // de retour — et un animateur qui a perdu son mot de passe la veille de
      // sa fête ne doit pas devoir réveiller l'administrateur.
      res.json({ recovery, ...(await identite(req, res, found)) })
    }),
  )
}
