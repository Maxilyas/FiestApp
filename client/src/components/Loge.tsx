import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { CarteDeLaLoge, PiecesDeLaLoge } from './LogeTete'
import { MaGerbe, MonFond, MonTitre, PieceDeLAvatar, emojiDUnTitre } from './Apparence'
import { MaVitrine } from './Trophees'
import { MesThemes } from './Boutique'
import { choixDialog, confirmDialog, promptDialog } from './Dialog'
import { Icon } from './Icon'
import { Feuille } from './Pieces'
import { Avatar } from './Avatar'
import type { ChoixDuProfil, GardeDeLaLoge, PropsDUnePiece } from './choix'
import { aLaDemande, useALaDemande } from '../aLaDemande'
import { rendreLeFocus } from '../focus'
import { essayerTheme, finirLEssai } from '../themeJoueur'
import { api } from '../api'
import { finitionSur, type PublicProfileDetail } from '../../../shared/profil'
import { espacesFines } from '../../../shared/typographie'
import { nomDuTitre } from '../../../shared/sentiers'
import { bordurePortee } from '../../../shared/duels'
import type { Matiere } from '../../../shared/matieres'
import { NOM_D_UNE_TENUE_MAX, TENUES_MAX, laTenuePortee, type LookDUneTenue, type TenueGardee } from '../../../shared/tenues'
import { compteDesNouveautes, type NouveautesDeLaLoge } from '../../../shared/piecesDeLaLoge'
import {
  PIECES_DE_LA_LOGE,
  avatarMontre,
  avecLEssai,
  calqueDOuverture,
  calquesDe,
  carteAvecLEssai,
  cibleDeLEclat,
  ceQuIlAPorter,
  dOuDUnTitre,
  essaiDeLaTenue,
  essaiDemande,
  essaiVide,
  essayer as avecUnePiece,
  lignesDeLEssai,
  nouveautes,
  retenirLesVus,
  themeDeLaRotation,
  vitrineVue,
  type CalqueDeLAvatar,
  type Essai,
  type LigneDEssai,
  type PieceDeLaLoge,
  type VusDeLaLoge,
} from '../../../shared/loge'

/** Sa carte entière, en grand : elle ne vient qu'au toucher, comme au profil. */
const carteJoueur = aLaDemande(() => import('./CarteJoueur'))

// La loge : « M'habiller », derrière son bouton du profil — tout ce qu'on
// porte, au même endroit (la maquette validée par le propriétaire le 12
// octobre 2026). Sa carte en tête montre l'essai ; dessous, les six pièces
// sur une rangée — ce que la salle voit, puis ce que lui seul voit —, le
// panneau de la pièce touchée, et, dès qu'on essaie quelque chose, la barre
// qui le dit : « Annuler », « Porter ». Les règles de l'essai sont pures
// (`shared/loge.ts`) ; la carte et la rangée, légères, à part
// (`LogeTete.tsx`) ; ici, l'essai et ce qu'il a déjà vu.

// ── Ce qu'il a déjà vu ───────────────────────────────────────────────────
// Retenu par le serveur, pour tous ses appareils (`profile_loge_vus`) : sur
// ce téléphone seulement jusqu'au 14 octobre 2026, ce qu'on regardait sur
// l'ordinateur se redisait nouveau sur le téléphone, et la pastille ne
// pouvait vivre que sur la page du profil.

/** Ce que le serveur dit qu'il a vu ; rien de lu — une base qui s'est tue, un serveur d'avant —, rien n'est nouveau. */
const vusDe = (profil: PublicProfileDetail): VusDeLaLoge => profil.vusDeLaLoge ?? {}

/** Deux retenues qui disent la même chose : la seconde ne repart pas au serveur. */
function memesVus(a: VusDeLaLoge, b: VusDeLaLoge): boolean {
  return PIECES_DE_LA_LOGE.every(({ id }) => {
    const x = a[id]
    const y = b[id]
    return !x || !y ? x === y : x.length === y.length && x.every((k, i) => k === y[i])
  })
}

/**
 * Retient ce qu'il a vu : la page d'abord (`onVus`), qui recompte ses
 * pastilles, puis le serveur. Rien ne part si rien n'a changé ; un envoi
 * raté se tait — la pastille reviendra au prochain passage, rien ne casse.
 * Un serveur qui n'a pas su lire ce qu'il a vu ne se voit rien écrire
 * par-dessus : il effacerait ce qui restait à voir.
 */
function retenir(profil: PublicProfileDetail, vus: VusDeLaLoge, onVus?: (vus: VusDeLaLoge) => void) {
  if (profil.vusDeLaLoge === undefined) return
  if (profil.vusDeLaLoge && memesVus(profil.vusDeLaLoge, vus)) return
  onVus?.(vus)
  void api.joueur.retenirLesVus(vus).catch(() => {})
}

/**
 * La première fois qu'un profil paraît — ici ou sur un autre appareil —, ce
 * qu'il a se retient tel quel : la prochaine nouveauté aura sa pastille. Sans
 * ça, seul un passage par la loge commençait le compte.
 */
export function retenirLesPremiersVus(profil: PublicProfileDetail, onVus?: (vus: VusDeLaLoge) => void) {
  const vus = vusDe(profil)
  if (PIECES_DE_LA_LOGE.every(p => vus[p.id])) return
  retenir(profil, retenirLesVus(ceQuIlAPorter(profil), vus, null), onVus)
}

/**
 * Ce que la loge a de neuf depuis son dernier passage, compté : la pastille
 * rouge de « M'habiller » et de « Profil », et la pièce où la loge s'ouvre.
 * La règle que le serveur compte pour l'accueil (`GET /api/joueur/nouveautes`).
 */
export function nouveautesDuProfil(profil: PublicProfileDetail): NouveautesDeLaLoge {
  return compteDesNouveautes(nouveautes(ceQuIlAPorter(profil), vusDe(profil)))
}

// ── L'essai qu'une fin de partie demande ─────────────────────────────────

/** Ce qu'une fin de partie demande d'essayer (`/profil?essayer=nuit#fond`), lu une fois, à l'ouverture. */
function lireLEssaiDemande(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('essayer')
  } catch {
    return null
  }
}

/** L'essai posé, l'adresse l'oublie : un rechargement ou une autre pièce ne le reposeraient pas. */
function oublierLEssaiDemande() {
  const q = new URLSearchParams(window.location.search)
  if (!q.has('essayer')) return
  q.delete('essayer')
  const reste = q.toString()
  history.replaceState(history.state, '', `${window.location.pathname}${reste ? `?${reste}` : ''}${window.location.hash}`)
}

// ── La loge ──────────────────────────────────────────────────────────────

export function Loge({
  profil,
  piece,
  onPiece,
  busy,
  enregistrer,
  erreur,
  garde,
  onVus,
  onTenues,
}: {
  profil: PublicProfileDetail
  piece: PieceDeLaLoge
  onPiece: (piece: PieceDeLaLoge) => void
  busy: boolean
  /** L'enregistrement de la page : vrai s'il a pris. */
  enregistrer: (patch: ChoixDuProfil) => Promise<boolean>
  /** Le refus du dernier enregistrement, que la barre de l'essai dit. */
  erreur?: string
  /** Ce que la page demande à la loge avant de la quitter (`GardeDeLaLoge`) : la loge l'y pose, tant qu'elle est là. */
  garde?: MutableRefObject<GardeDeLaLoge | null>
  /** Ce qu'il vient de voir : la page le garde, et recompte la pastille de « Profil ». */
  onVus?: (vus: VusDeLaLoge) => void
  /** Ses tenues, gardées, renommées ou retirées : la page les garde dans le profil qu'elle tient. */
  onTenues?: (tenues: TenueGardee[]) => void
}) {
  // « Essayer », à la fin d'une partie : ce qu'elle vient d'ouvrir arrive déjà sur la carte.
  const [essai, setEssai] = useState<Essai>(() => essaiDemande(piece, lireLEssaiDemande(), profil))
  useEffect(() => oublierLEssaiDemande(), [])
  // Ce qui était nouveau à l'ouverture le reste le temps de la visite ; la
  // pastille d'une pièce, elle, s'éteint dès qu'on l'a regardée.
  const [neufs] = useState(() => nouveautes(ceQuIlAPorter(profil), vusDe(profil)))
  const [regardees, setRegardees] = useState<ReadonlySet<PieceDeLaLoge>>(() => new Set([piece]))
  // Le calque ouvert de la pièce « Avatar » : celui qu'un lien « Essayer » demande, sinon le premier qui a du neuf,
  // sinon « Avatar ». La loge le tient : une autre pièce, puis celle-ci, le retrouve.
  const [calque, setCalque] = useState<CalqueDeLAvatar>(() => calqueDOuverture(essai, neufs.avatar, calquesDe(profil)))
  useEffect(() => {
    setRegardees(r => (r.has(piece) ? r : new Set([...r, piece])))
    // La page rend le profil à jour (`onVus`) : relue, la pièce n'a plus rien de neuf, rien ne repart.
    retenir(profil, retenirLesVus(ceQuIlAPorter(profil), vusDe(profil), piece), onVus)
  }, [piece, profil])

  // Le thème essayé habille toute la page — la carte, à fond, garde ses
  // couleurs ; la loge quittée, la page reprend le sien.
  // Un camp essayé habille la page de même, sous le thème essayé ou le sien.
  // Ses thèmes au fil des jours essayés habillent la page de celui du jour.
  useEffect(() => {
    const essaye = essai.rotation !== undefined ? themeDeLaRotation(essai.rotation, profil) : essai.theme
    if (essaye === undefined && essai.camp === undefined) finirLEssai()
    else void essayerTheme(essaye !== undefined ? essaye : (profil.theme ?? null), essai.camp !== undefined ? essai.camp : (profil.camp ?? null))
  }, [essai.theme, essai.rotation, essai.camp, profil.theme, profil.camp, profil.boutique?.jour])
  useEffect(() => () => finirLEssai(), [])

  // La tenue que la carte montre, s'il en a glissé une (le paquet de cartes), par son identifiant : un rang glisserait
  // sur la voisine quand une tenue s'en va. Toucher un calque ne la quitte plus (le 5 décembre 2026) : c'est elle qu'il
  // règle, et elle qui suivra ce qu'il porte (`porter`) — elle se quittait, et ce qu'on venait de régler sur une tenue
  // n'était gardé nulle part.
  const [tenueMontree, setTenueMontree] = useState<string | null>(null)
  // Le titre qu'il porte, touché dans la pièce « Titre » : le toucher ne l'essaie pas, et la barre ne disait rien de lui.
  // Elle dit maintenant d'où il vient (`dOuDuTitre`), jusqu'à ce qu'un autre titre soit touché, qu'il la ferme, change
  // de pièce, ou que l'essai change autrement — « Annuler », « Porter », une tenue glissée (`titreTouche`).
  const [porteTouche, setPorteTouche] = useState(false)
  const titreTouche = useRef(false)
  useEffect(() => setPorteTouche(false), [piece])
  useEffect(() => {
    if (!titreTouche.current) setPorteTouche(false)
    titreTouche.current = false
  }, [essai])
  // Un toucher pendant l'enregistrement ne change rien : l'essai qui part est celui qu'on porte.
  const essayer = (morceau: Essai) => {
    if (busy) return
    setEssai(e => avecUnePiece(e, morceau, profil))
    const t = morceau.titre
    if (t !== undefined) {
      titreTouche.current = true
      const lePorte = t !== null && t === (profil.titre ?? null)
      // Retouché quand la barre ne parle que de lui, il la referme : un seul geste l'ouvre et la ferme.
      setPorteTouche(avant => lePorte && !(avant && essai.titre === undefined))
    }
  }
  // ── Ses tenues ──
  const tenues = profil.tenues ?? []
  const portee = laTenuePortee(tenues, profil)
  // La tenue que la carte montre : celle qu'il a glissée, sinon celle qu'il porte — c'est elle que les calques règlent.
  const glissee = tenueMontree === null ? -1 : tenues.findIndex(t => t.id === tenueMontree)
  const montree = glissee >= 0 ? glissee : portee
  /**
   * Porte tout l'essai d'un coup : vrai s'il est porté — ou s'il n'y avait rien à porter. `tenue`, celle qui suit ce
   * qu'il porte alors (`tenuesQuiSuivent`, que le serveur applique) ; null, aucune ne bouge.
   */
  const porterAvec = async (tenue: string | null): Promise<boolean> => {
    if (essaiVide(essai)) return true
    if (busy || !(await enregistrer({ ...essai, tenue }))) return false
    // Le thème essayé — ou son camp — devient le thème porté, sans repasser par l'ancien.
    if (essai.theme !== undefined || essai.rotation !== undefined || essai.camp !== undefined) finirLEssai(true)
    setEssai({})
    setTenueMontree(null)
    return true
  }
  /**
   * « Porter » : la tenue qu'il réglait suit — celle que la carte montrait, sinon celle qu'il portait (le 5 décembre
   * 2026 ; le propriétaire : « par défaut il faudrait que ça sauvegarde automatiquement sur la tenue que l'on a de
   * base »). Sans tenue portée ni montrée, rien ne suit : aucune des siennes n'est écrasée par mégarde.
   */
  const porter = (): Promise<boolean> => porterAvec(tenues[montree]?.id ?? null)

  const [listeOuverte, setListeOuverte] = useState(false)
  const [refusDesTenues, setRefusDesTenues] = useState<string | undefined>()
  /** Une tenue sur la carte, à l'essai : son look remplace celui de l'essai ; le reste — un titre, un thème — reste. */
  const montrerTenue = (i: number) => {
    const t = tenues[i]
    if (!t || busy) return
    setEssai(e => ({ ...sansLeLook(e), ...essaiDeLaTenue(t.look, profil) }))
    setTenueMontree(t.id)
  }
  const glisser = (pas: 1 | -1) => {
    const n = tenues.length
    if (n === 0) return
    const depuis = montree >= 0 ? montree : pas === 1 ? -1 : 0
    montrerTenue((((depuis + pas) % n) + n) % n)
  }
  /** Une réponse des tenues, ou son refus, dit dans la liste. */
  const tenir = async (appel: () => Promise<{ tenues: TenueGardee[] }>) => {
    try {
      onTenues?.((await appel()).tenues)
      setRefusDesTenues(undefined)
    } catch (e) {
      setRefusDesTenues(e instanceof Error ? e.message : 'Impossible pour l’instant — réessaie dans un instant')
    }
  }
  // « Nouvelle tenue » (le propriétaire, le 5 décembre 2026 : « si vraiment on veut sauvegarder avec une nouvelle tenue
  // il faudrait cliquer ») : un essai en cours se porte d'abord, sans toucher à aucune de ses tenues — c'est le geste de
  // qui veut garder celle d'avant —, puis la nouvelle naît de ce qu'il porte. C'est elle qu'il porte alors
  // (`laTenuePortee`, la dernière au même look), et elle qui suivra ce qu'il change. Le serveur ne refuse plus un
  // doublon : un second toucher parti pendant l'aller-retour en ferait deux (`enCreation`).
  const enCreation = useRef(false)
  const nouvelleTenue = async () => {
    if (busy || enCreation.current) return
    enCreation.current = true
    try {
      if (await porterAvec(null)) await tenir(() => api.joueur.garderUneTenue())
    } finally {
      enCreation.current = false
    }
  }
  const renommer = async (t: TenueGardee) => {
    const nom = await promptDialog({ title: 'Renommer la tenue', input: { value: t.nom, maxLength: NOM_D_UNE_TENUE_MAX }, confirmLabel: 'Renommer' })
    if (nom === null || !nom.trim() || nom.trim() === t.nom) return
    await tenir(() => api.joueur.renommerUneTenue(t.id, nom))
  }
  const retirer = async (t: TenueGardee) => {
    if (!(await confirmDialog({ title: `Retirer « ${t.nom} » ?`, message: 'Ce que tu portes ne change pas.', confirmLabel: 'Retirer', danger: true }))) return
    // La tenue montrée s'en va : la carte garde l'essai, sans son nom.
    if (tenues[montree]?.id === t.id) setTenueMontree(null)
    await tenir(() => api.joueur.retirerUneTenue(t.id))
  }

  // La page qui quitte la loge le lui demande d'abord — « ← Mon profil », un
  // lien, le retour du navigateur (`GardeDeLaLoge`) : un essai qu'on n'avait
  // pas porté se perdait en silence (le retour d'un joueur du 14 octobre
  // 2026). La garde lit l'essai du moment, pas celui de sa pose.
  const dernier = useRef({ essai, porter, profil })
  dernier.current = { essai, porter, profil }
  // Il a choisi de partir : ni la garde ni le navigateur ne le retiennent plus, jusqu'au prochain essai.
  const laisserPartir = useRef(false)
  useEffect(() => {
    laisserPartir.current = false
  }, [essai])
  useEffect(() => {
    if (!garde) return
    garde.current = gardeDeLEssai(() => dernier.current, laisserPartir)
    return () => {
      garde.current = null
    }
  }, [garde])

  const lignes = lignesDeLEssai(essai, profil)
  const aUnEssai = lignes.length > 0
  // Ce qui a ouvert le titre que la barre dit ; rien à l'essai et celui qu'il porte touché, elle le dit seule, sans
  // rien à porter (`BarreDuTitrePorte`).
  const dOu = dOuDuTitre(lignes, essai, piece, porteTouche, profil)
  const sonTitreTouche = !aUnEssai && dOu?.porte ? dOu : undefined
  // La barre part avec l'essai qu'elle portait ou annulait : le focus tombait
  // sur la page. Il revient au panneau de la pièce ouverte — pas à son
  // onglet, dont `rendreLeFocus` retirerait l'arrêt du Tab.
  const loge = useRef<HTMLDivElement>(null)
  const avaitUnEssai = useRef(aUnEssai)
  useEffect(() => {
    if (avaitUnEssai.current && !aUnEssai) rendreLeFocus(loge.current, ['.loge-panneau'])
    avaitUnEssai.current = aUnEssai
  }, [aUnEssai])
  // De même quand la barre du titre porté se ferme, « Fermer » parti avec elle.
  const dePorte = !!sonTitreTouche
  const avaitSonTitre = useRef(dePorte)
  useEffect(() => {
    if (avaitSonTitre.current && !dePorte) rendreLeFocus(loge.current, ['.loge-panneau'])
    avaitSonTitre.current = dePorte
  }, [dePorte])
  // Recharger, fermer l'onglet, partir par une adresse tapée : le navigateur demande, à sa façon.
  useEffect(() => {
    if (!aUnEssai) return
    const retenir = (e: BeforeUnloadEvent) => {
      if (laisserPartir.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', retenir)
    return () => window.removeEventListener('beforeunload', retenir)
  }, [aUnEssai])

  // Sa carte, touchée : en grand, telle que la salle la verrait s'il portait l'essai.
  const [enGrand, setEnGrand] = useState(false)
  const laCarte = useALaDemande(carteJoueur, enGrand)
  const props: PropsDUnePiece = {
    profil,
    essai,
    essayer,
    busy,
    neufs: new Set(neufs[piece]),
    // Définitif : il ne passe jamais par l'essai, ni par « Porter ».
    eclater: async cle => {
      const depense: ChoixDuProfil = { eclatDeReserve: cle }
      return !busy && (await enregistrer(depense))
    },
    // Définitif aussi. Taillée, la matière s'essaie aussitôt sur la carte, si
    // c'est lui qu'elle montre : « Porter » la garde.
    tailler: async (cle, matiere) => {
      const depense: ChoixDuProfil = { matiereDeReserve: { cle, matiere } }
      if (busy || !(await enregistrer(depense))) return false
      if (cibleDeLEclat(avatarMontre(profil, essai), profil.eclats) === cle) essayer({ eclat: { cle, brille: true, matiere } })
      return true
    },
  }
  // La carte montre l'essai.
  const vu = avecLEssai(profil, essai)
  // Le nom de la tenue gardée qu'elle montre, à la place d'« Aperçu » — pas celle qu'il porte : elle n'a rien à essayer.
  const nomMontre = montree >= 0 && montree !== portee ? (tenues[montree]?.nom ?? null) : null
  // Quelque chose de ce que la salle voit est à l'essai : la carte le montre, « Aperçu ».
  const apercu = (['avatar', 'legendaire', 'finition', 'bordure', 'motif', 'titre', 'vitrine', 'fond', 'eclat', 'sceau'] as const).some(k => essai[k] !== undefined)
  return (
    <div className="loge" ref={loge}>
      <CarteDeLaLoge
        vu={vu}
        vitrine={vitrineVue(vu)}
        apercu={apercu}
        essaye={{
          avatar: essai.avatar !== undefined || essai.legendaire !== undefined || essai.finition !== undefined || essai.bordure !== undefined || essai.motif !== undefined || !!essai.eclat || essai.sceau !== undefined,
          titre: essai.titre !== undefined,
          vitrine: essai.vitrine !== undefined,
        }}
        paquet={{ noms: tenues.map(t => t.nom), portee, montree, onCintre: () => setListeOuverte(true), onGlisser: glisser }}
        tenueMontree={nomMontre}
        onOuvrir={() => setEnGrand(true)}
      />
      {listeOuverte && (
        <ListeDesTenues
          profil={profil}
          tenues={tenues}
          portee={portee}
          montree={montree}
          busy={busy}
          refus={refusDesTenues}
          onMontrer={i => {
            montrerTenue(i)
            setListeOuverte(false)
          }}
          onNouvelle={() => void nouvelleTenue()}
          onRenommer={t => void renommer(t)}
          onRetirer={t => void retirer(t)}
          onFermer={() => {
            setListeOuverte(false)
            setRefusDesTenues(undefined)
          }}
        />
      )}
      {enGrand && laCarte && laCarte !== 'perdu' && (
        <laCarte.CarteJoueur
          adresse="/api/joueur/carte"
          retouche={apercu ? c => carteAvecLEssai(c, profil, essai) : undefined}
          // L'aperçu se porte d'ici : la carte se ferme, la barre de la loge dit ce qui a pris — ou le refus.
          pied={
            apercu ? (
              <>
                <p className="muted small">Rien n’est encore porté : la salle voit ta tenue d’avant.</p>
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  aria-disabled={busy || undefined}
                  onClick={() => {
                    if (busy) return
                    setEnGrand(false)
                    void porter()
                  }}
                >
                  Porter
                </button>
              </>
            ) : undefined
          }
          onFermer={() => setEnGrand(false)}
        />
      )}
      <PiecesDeLaLoge actif={piece} onChoisir={onPiece} neuves={new Set(PIECES_DE_LA_LOGE.filter(p => neufs[p.id].length > 0 && !regardees.has(p.id)).map(p => p.id))} />
      <div className="loge-panneau" role="tabpanel" id="loge-panneau" aria-labelledby={`loge-${piece}`}>
        {piece === 'avatar' && <PieceDeLAvatar {...props} calque={calque} onCalque={setCalque} />}
        {piece === 'titre' && <MonTitre {...props} />}
        {/* La vitrine seule : « Le reste de ta carte se remplit tout seul. », dessous, est parti le 17 novembre 2026 — « pas
            besoin de mettre du texte à chaque fois, ça doit être compréhensible et intuitif. Ça fait perdre de la place
            pour rien » (le propriétaire) ; la carte, collée en haut, montre ce qu'elle remplit. */}
        {piece === 'vitrine' && <MaVitrine {...props} />}
        {piece === 'fond' && <MonFond {...props} />}
        {piece === 'theme' && <MesThemes {...props} />}
        {piece === 'gerbe' && <MaGerbe {...props} />}
      </div>
      {/* Toujours là, vide d'abord : une région qui apparaît avec son texte n'est pas toujours lue. */}
      <p className="sr-only" role="status">
        {annonceDeLaBarre(lignes, dOu, !!sonTitreTouche)}
      </p>
      {aUnEssai && (
        <BarreDEssai
          lignes={lignes}
          dOu={dOu}
          titre={nomMontre ?? undefined}
          busy={busy}
          erreur={erreur}
          onAnnuler={() => {
            setEssai({})
            setTenueMontree(null)
          }}
          onPorter={() => void porter()}
        />
      )}
      {sonTitreTouche && <BarreDuTitrePorte dOu={sonTitreTouche} onFermer={() => setPorteTouche(false)} />}
    </div>
  )
}

/**
 * La garde de la loge (`GardeDeLaLoge`), sur l'essai du moment (`moment`) :
 * un essai attend-il, et que faire de lui. Le dialogue dit ce qu'on essaie,
 * puis « Porter » — partir une fois porté, rester sur un refus, que la barre
 * dit —, « Partir sans » ou « Rester ». Parti, plus rien ne le retient
 * (`laisserPartir`), le navigateur non plus. Le dialogue se passe en
 * paramètre : un test y répond sans écran.
 */
export function gardeDeLEssai(
  moment: () => { essai: Essai; profil: PublicProfileDetail; porter: () => Promise<boolean> },
  laisserPartir: { current: boolean },
  dialogue: typeof choixDialog = choixDialog,
): GardeDeLaLoge {
  return {
    enCours: () => !laisserPartir.current && !essaiVide(moment().essai),
    demander: async () => {
      const { essai, profil, porter } = moment()
      if (laisserPartir.current || essaiVide(essai)) return true
      const choix = await dialogue({
        title: 'Porter avant de partir ?',
        message: `À l’essai : ${lignesDeLEssai(essai, profil)
          .map(l => l.nom)
          .join(' · ')}.\nSans « Porter », tu gardes ta tenue d’avant.`,
        confirmLabel: 'Porter',
        cancelLabel: 'Rester',
        alternative: { label: 'Partir sans', danger: true },
      })
      // « Rester », Échap ou le voile : la loge reste, l'essai avec.
      if (!choix) return false
      if (choix.geste === 'confirmer' && !(await porter())) return false
      laisserPartir.current = true
      return true
    },
  }
}

/** Un titre dont la barre dit d'où il vient. */
export interface DOuDuTitre {
  cle: string
  /** Son nom, entre guillemets, comme la barre écrit un titre. */
  nom: string
  /** L'emoji de sa case dans la grille. */
  emoji: string
  /** Ce qui l'a ouvert (`dOuVientLeTitre`). */
  texte: string
  /** Celui qu'il porte : le toucher ne l'essaie pas. */
  porte: boolean
  /** La barre le nomme déjà — seul à l'essai — : sa phrase n'a pas à le redire à l'oreille. */
  nomme: boolean
}

/**
 * Le titre dont la barre dit d'où il vient. Dans la pièce « Titre », le titre essayé — même avec un avatar essayé avant
 * lui : c'est là qu'on vient de le toucher —, ou celui qu'il porte, touché sans autre titre à l'essai (`porteTouche` ;
 * le 30 novembre 2026 : le toucher ne l'essaie pas, et la barre ne disait rien de lui). Ailleurs, le titre essayé seul
 * à l'essai ; plusieurs changements, la barre les compte.
 */
export function dOuDuTitre(
  lignes: readonly LigneDEssai[],
  essai: Essai,
  piece: PieceDeLaLoge,
  porteTouche: boolean,
  profil: Partial<Pick<PublicProfileDetail, 'titre' | 'hautsFaits'>>,
): DOuDuTitre | undefined {
  const cle = piece === 'titre' ? (porteTouche && essai.titre === undefined ? profil.titre : essai.titre) : lignes.length === 1 ? essai.titre : null
  const texte = dOuDUnTitre(cle, profil)
  if (!cle || !texte) return undefined
  return { cle, nom: `« ${nomDuTitre(cle) ?? cle} »`, emoji: emojiDUnTitre(cle), texte, porte: cle === (profil.titre ?? null), nomme: lignes.length === 1 && essai.titre === cle }
}

/**
 * Ce que la région d'état dit de la barre : l'essai, pièce par pièce, et d'où vient le titre qu'elle dit — à part
 * quand ce n'est pas lui qu'on essaie ; ou le titre porté touché seul.
 */
export function annonceDeLaBarre(lignes: readonly LigneDEssai[], dOu: DOuDuTitre | undefined, seul: boolean): string {
  if (seul && dOu) return `${dOu.nom}, titre porté : ${dOu.texte}.`
  if (lignes.length === 0) return ''
  const essai = `À l’essai : ${lignes.map(l => `${l.nom}, ${l.detail}${l.dOu ? ` : ${l.dOu}` : ''}`).join(' ; ')}.`
  return dOu?.porte ? `${essai} ${dOu.nom}, porté : ${dOu.texte}.` : essai
}

/**
 * La rangée qui dit d'où vient le titre, sous le nom et les boutons d'une barre : l'emoji de sa case, pour retrouver
 * d'un coup d'œil de quel titre elle parle — et son nom à l'oreille quand la barre ne le dit pas. Une fonction, pas un
 * composant : les deux barres l'écrivent dans leur arbre même.
 */
function rangeeDOu(dOu: DOuDuTitre) {
  return (
    <p className="loge-barre-dou">
      {dOu.emoji && <span aria-hidden="true">{`${dOu.emoji} `}</span>}
      {!dOu.nomme && <span className="sr-only">{`${dOu.nom}${dOu.porte ? ', porté' : ''} : `}</span>}
      {espacesFines(dOu.texte)}
    </p>
  )
}

/**
 * La barre du titre qu'il porte, touché sans rien à l'essai : rien à essayer, rien à porter — son nom, « Titre porté »,
 * d'où il vient, et « Fermer », qu'un nouveau toucher du titre vaut aussi. La même barre, au même endroit que celle de
 * l'essai : on n'apprend pas deux façons de lire d'où vient un titre.
 */
export function BarreDuTitrePorte({ dOu, onFermer }: { dOu: DOuDuTitre; onFermer: () => void }) {
  return (
    <div className="loge-barre avec-dou">
      <span className="loge-barre-texte">
        <b>{dOu.nom}</b>
        <span className="muted small">Titre porté</span>
      </span>
      <button type="button" className="btn btn-ghost" onClick={onFermer}>
        Fermer
      </button>
      {/* La barre le nomme en tête : sa phrase ne le redit pas à l'oreille. */}
      {rangeeDOu({ ...dOu, nomme: true })}
    </div>
  )
}

/**
 * La barre de l'essai, en bas, à la place du menu : ce qu'on essaie — une
 * pièce par son nom, plusieurs comptées —, « Annuler », qui rend la tenue
 * d'avant sans rien envoyer, et « Porter », qui enregistre tout d'un coup.
 *
 * Sous un titre essayé — ou celui qu'il porte, touché avec un autre essai en
 * cours —, ce qui l'a ouvert, sur toute la largeur de la barre, sous son nom
 * et ses deux boutons (`dOu`, `dOuDuTitre` ; le souhait du propriétaire du
 * 30 novembre 2026 : « quand on clique sur Titre, j'aimerais bien voir comment
 * on l'a obtenu, là où ça s'affiche porter »). À la place de « Titre », à côté
 * des boutons, il n'avait que 157 px en 360 de large : « Dix bonnes réponses
 * d'affilée » s'y coupait au bout. La barre monte alors plus haut que le menu,
 * et la page le lui rend (`.loge-barre-dou`, `styles.css`).
 */
export function BarreDEssai({
  lignes,
  titre,
  dOu,
  busy,
  erreur,
  onAnnuler,
  onPorter,
}: {
  lignes: LigneDEssai[]
  /** Le nom de la tenue gardée qu'on essaie : il dit l'essai, ses pièces dessous. */
  titre?: string
  /** Ce qui a ouvert le titre essayé (`dOuDuTitre`). */
  dOu?: DOuDuTitre
  busy: boolean
  /** Le refus du serveur, dit là où l'on a touché « Porter » : en bas de la page, il passait sous la barre. */
  erreur?: string
  onAnnuler: () => void
  onPorter: () => void
}) {
  const une = lignes.length === 1 && !titre ? lignes[0] : null
  return (
    <div className={'loge-barre' + (dOu ? ' avec-dou' : '')}>
      <span className="loge-barre-texte">
        <b>{titre ?? (une ? une.nom : `${lignes.length} changements`)}</b>
        {erreur ? (
          <span className="error small" role="alert">
            {erreur}
          </span>
        ) : (
          <span className="muted small">{une ? une.detail : lignes.map(l => l.nom).join(' · ')}</span>
        )}
      </span>
      <button type="button" className="btn btn-ghost" onClick={onAnnuler}>
        Annuler
      </button>
      <button type="button" className="btn btn-primary" aria-disabled={busy || undefined} onClick={onPorter}>
        Porter
      </button>
      {dOu && rangeeDOu(dOu)}
    </div>
  )
}

/** Les champs de l'essai qu'une tenue remet : le look. */
const DU_LOOK = ['avatar', 'legendaire', 'finition', 'bordure', 'motif', 'sceau', 'fond', 'eclat'] as const

/** L'essai sans son look : ce qu'une tenue laisse — un titre, une vitrine, un thème, une gerbe. */
function sansLeLook(essai: Essai): Essai {
  const reste: Essai = { ...essai }
  for (const k of DU_LOOK) delete reste[k]
  return reste
}

/** Le look d'une tenue, dessiné : son avatar, sa version, sa finition, sa bordure et son motif, son sceau. */
function AvatarDUneTenue({ look, profil }: { look: LookDUneTenue; profil: PublicProfileDetail }) {
  const e = look.eclat
  return (
    <Avatar
      avatar={look.avatar}
      legendaire={look.legendaire ?? undefined}
      finition={finitionSur(look.legendaire, look.finition, profil.niveau)}
      eclat={e ? (e.brille ? ((e.matiere as Matiere | null) ?? true) : false) : false}
      sceau={look.sceau && !!look.legendaire && (profil.scelles ?? []).includes(look.legendaire)}
      bordure={bordurePortee(look.bordure, profil.bordures, look.motif)}
    />
  )
}

/**
 * La liste de ses tenues, au cintre de la carte : chacune une petite carte, à
 * son fond — son avatar, son nom, « Portée » —, qu'un toucher met sur la
 * carte, à l'essai ; la renommer, la retirer. « Nouvelle tenue » au pied :
 * ce qu'il porte — un essai en cours compris, qui se porte d'abord —, gardé
 * à part de celle qu'il réglait. Six au plus.
 */
function ListeDesTenues({
  profil,
  tenues,
  portee,
  montree,
  busy,
  refus,
  onMontrer,
  onNouvelle,
  onRenommer,
  onRetirer,
  onFermer,
}: {
  profil: PublicProfileDetail
  tenues: readonly TenueGardee[]
  portee: number
  montree: number
  busy: boolean
  refus?: string
  onMontrer: (i: number) => void
  onNouvelle: () => void
  onRenommer: (t: TenueGardee) => void
  onRetirer: (t: TenueGardee) => void
  onFermer: () => void
}) {
  const pleine = tenues.length >= TENUES_MAX
  return (
    <Feuille
      titre="Mes tenues"
      onFermer={onFermer}
      pied={
        <div className="tenues-pied">
          {refus ? (
            <span className="error small" role="alert">
              {refus}
            </span>
          ) : (
            <span className="muted small">{`${tenues.length} sur ${TENUES_MAX}`}</span>
          )}
          <button type="button" className="btn btn-primary" aria-disabled={busy || pleine || undefined} onClick={() => !busy && !pleine && onNouvelle()}>
            <Icon name="plus" />
            Nouvelle tenue
          </button>
        </div>
      }
    >
      {tenues.length === 0 ? (
        <p className="muted small">Une tenue garde ce que tu portes, et suit ce que tu y changes. Glisse ta carte pour passer de l’une à l’autre.</p>
      ) : (
        <ul className="tenues-liste">
          {tenues.map((t, i) => (
            <li key={t.id} className={'tenue-rangee' + (t.look.fond ? ` carte-fond fond-${t.look.fond}` : '') + (i === montree ? ' montree' : '')}>
              <button type="button" className="tenue-montrer" aria-pressed={i === montree} onClick={() => onMontrer(i)}>
                <span className="tenue-dessin" aria-hidden="true">
                  <AvatarDUneTenue look={t.look} profil={profil} />
                </span>
                <span className="tenue-nom">
                  <b>{t.nom}</b>
                  {i === portee && <small>Portée</small>}
                </span>
              </button>
              <button type="button" className="tenue-geste" aria-label={`Renommer ${t.nom}`} onClick={() => onRenommer(t)}>
                <Icon name="edit" />
              </button>
              <button type="button" className="tenue-geste" aria-label={`Retirer ${t.nom}`} onClick={() => onRetirer(t)}>
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Feuille>
  )
}
