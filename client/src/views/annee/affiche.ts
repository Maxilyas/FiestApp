// L'affiche à partager de « Ton année » : dessinée par la page sur un `canvas`,
// sans dépendance, au format d'une story (1080 × 1920), puis partagée comme un
// fichier (`navigator.share({ files })`) — enregistrée là où le partage de
// fichier n'existe pas. Aujourd'hui l'application ne partage que des
// adresses : une image se poste là où un lien ne se lirait pas.
//
// Ce qu'elle dit vient des mêmes dérivations que les écrans (`recit.ts`) : ses
// chiffres sont ceux du récap. L'avatar s'y dessine par son emoji, ou par la
// peinture d'un légendaire — son illustration, rare s'il a son Éclat : c'est
// l'image qu'on poste, et un Phénix réduit à une initiale ne se reconnaissait
// pas (le 7 décembre 2026). Ce qui n'a pas de peinture simple à charger (un
// portrait, un compagnon, un Divin) garde l'initiale de son prénom, dans le même
// cercle d'or. Un joueur n'a qu'un avatar : on ne montre pas l'emoji d'en
// dessous à qui porte un médaillon.

import type { AnneeDUnJoueur } from '../../../../shared/annee'
import { IMAGES } from '../../components/legendaires-peints'
import { COULEURS_DES_RARETES, chiffresDeLAffiche, nomDeLaRarete, partEcrite, verdictDe, type ChiffreDeLAffiche } from './recit'

export const LARGEUR_DE_L_AFFICHE = 1080
export const HAUTEUR_DE_L_AFFICHE = 1920

const OR = '#d9b56a'
const OR_VIF = '#f0cd86'
const SERIF = "'Cormorant Garamond', Georgia, serif"
const SANS = "Figtree, 'Segoe UI', system-ui, sans-serif"

export interface DonneesDeLAffiche {
  annee: number
  prenom: string
  /** L'emoji qu'il porte, ou null sous un médaillon peint. */
  emoji: string | null
  /** La peinture de son légendaire (la même origine que la page : le canvas reste lisible), ou null. */
  peinture: string | null
  personnalite: { emoji: string; nom: string; rarete: string | null; couleur: string }
  chiffres: ChiffreDeLAffiche[]
}

export function donneesDeLAffiche(a: AnneeDUnJoueur): DonneesDeLAffiche {
  const v = verdictDe(a.personnalite)
  const r = a.personnalite.rarete
  return {
    annee: a.annee,
    prenom: a.joueur.nom,
    emoji: a.joueur.legendaire ? null : a.joueur.avatar,
    peinture: (() => {
      const images = a.joueur.legendaire ? IMAGES[a.joueur.legendaire] : undefined
      return images ? (a.joueur.eclat ? images.rare[0] : images.art[0]) : null
    })(),
    personnalite: {
      emoji: a.personnalite.emoji,
      nom: a.personnalite.nom,
      rarete: r && v ? (r === 'unique' ? `${nomDeLaRarete(r)} · ${v.chiffre}` : `${nomDeLaRarete(r)} · ${partEcrite(v.part)} des joueurs`) : null,
      couleur: r ? COULEURS_DES_RARETES[r] : OR,
    },
    chiffres: chiffresDeLAffiche(a),
  }
}

/** Ce que l'image montre, dit au lecteur d'écran (son `alt`) : l'affiche est une image, ses mots doivent s'entendre. */
export function texteDeLAffiche(d: DonneesDeLAffiche): string {
  const chiffres = d.chiffres.map(c => `${c.titre} : ${c.valeur}${c.sous ? ` (${c.sous})` : ''}`).join(', ')
  return `Mon année FiestApp ${d.annee}, ${d.prenom}. ${d.personnalite.nom}${d.personnalite.rarete ? `, ${d.personnalite.rarete}` : ''}. ${chiffres}.`
}

/** Une image de la page, chargée et décodée, ou null : une peinture qui manque ne doit pas coûter l'affiche. */
async function charger(src: string): Promise<HTMLImageElement | null> {
  try {
    const image = new Image()
    image.src = src
    await image.decode()
    return image
  } catch {
    return null
  }
}

/** Les polices de la page, attendues avant de dessiner : sans elles, le canvas écrirait en Georgia. */
async function polices(): Promise<void> {
  try {
    await Promise.all([document.fonts.load(`600 96px ${SERIF}`), document.fonts.load(`800 40px ${SANS}`), document.fonts.load(`500 32px ${SANS}`)])
  } catch {
    // Pas de `document.fonts` : les polices de repli feront l'affaire.
  }
}

/** Le texte le plus grand, jusqu'à `taille`, qui tient dans `largeur`. */
function ajuste(ctx: CanvasRenderingContext2D, texte: string, largeur: number, taille: number, police: (t: number) => string, plancher = 24): number {
  let t = taille
  ctx.font = police(t)
  while (t > plancher && ctx.measureText(texte).width > largeur) {
    t -= 2
    ctx.font = police(t)
  }
  return t
}

/** Coupe un texte en deux lignes au plus, au mot, pour la largeur donnée. */
function enLignes(ctx: CanvasRenderingContext2D, texte: string, largeur: number): string[] {
  const mots = texte.split(' ')
  const lignes: string[] = []
  let ligne = ''
  for (const mot of mots) {
    const essai = ligne ? `${ligne} ${mot}` : mot
    if (ctx.measureText(essai).width <= largeur || !ligne) ligne = essai
    else {
      lignes.push(ligne)
      ligne = mot
    }
  }
  if (ligne) lignes.push(ligne)
  return lignes.length <= 2 ? lignes : [lignes[0], lignes.slice(1).join(' ')]
}

function rectangleArrondi(ctx: CanvasRenderingContext2D, x: number, y: number, l: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + l, y, x + l, y + h, r)
  ctx.arcTo(x + l, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + l, y, r)
  ctx.closePath()
}

/** L'espacement des lettres, là où le canvas le sait (Chrome, Safari récents) ; ailleurs, rien. */
function espace(ctx: CanvasRenderingContext2D, px: number) {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string }
  if ('letterSpacing' in c) c.letterSpacing = `${px}px`
}

/** Dessine l'affiche sur le canvas donné, à sa taille de story. */
export async function dessinerLAffiche(canvas: HTMLCanvasElement, d: DonneesDeLAffiche): Promise<void> {
  await polices()
  const L = LARGEUR_DE_L_AFFICHE
  const H = HAUTEUR_DE_L_AFFICHE
  canvas.width = L
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Pas de canvas')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  // Le fond : la nuit chaude de FiestApp, une lueur d'or par le haut.
  const fond = ctx.createLinearGradient(0, 0, L * 0.4, H)
  fond.addColorStop(0, '#3a2516')
  fond.addColorStop(0.55, '#1a1412')
  fond.addColorStop(1, '#120d0b')
  ctx.fillStyle = fond
  ctx.fillRect(0, 0, L, H)
  const lueur = ctx.createRadialGradient(L / 2, 380, 40, L / 2, 380, 760)
  lueur.addColorStop(0, 'rgba(240, 140, 40, 0.42)')
  lueur.addColorStop(1, 'rgba(240, 140, 40, 0)')
  ctx.fillStyle = lueur
  ctx.fillRect(0, 0, L, H)

  // Des confettis épars, toujours les mêmes.
  let s = 7
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  const teintes = [OR, OR_VIF, '#ff8fab', '#7cf2a6', '#9b7bff', '#ffffff']
  // Sur les côtés seulement : semés au milieu, ils passaient sur le prénom et l'année.
  for (let i = 0; i < 46; i++) {
    const cote = r() < 0.5
    const x = cote ? 80 + r() * 230 : L - 80 - r() * 230
    const y = 80 + r() * 700
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(r() * Math.PI)
    ctx.globalAlpha = 0.35 + r() * 0.45
    ctx.fillStyle = teintes[i % teintes.length]
    ctx.fillRect(-7, -11, 14, 22)
    ctx.restore()
  }

  // Le cadre d'or.
  rectangleArrondi(ctx, 44, 44, L - 88, H - 88, 56)
  ctx.lineWidth = 4
  ctx.strokeStyle = 'rgba(217, 181, 106, 0.6)'
  ctx.stroke()

  // En tête.
  ctx.fillStyle = OR_VIF
  ctx.font = `800 34px ${SANS}`
  espace(ctx, 7)
  ctx.fillText('MON ANNÉE FIESTAPP', L / 2, 150)
  espace(ctx, 0)

  // L'avatar : son emoji dans un cercle d'or, la peinture de son légendaire, ou l'initiale de son prénom.
  const peinture = d.peinture ? await charger(d.peinture) : null
  const cx = L / 2
  const cy = 320
  ctx.beginPath()
  ctx.arc(cx, cy, 128, 0, Math.PI * 2)
  const disque = ctx.createRadialGradient(cx, cy - 40, 10, cx, cy, 128)
  disque.addColorStop(0, '#4a2c16')
  disque.addColorStop(1, '#1a1412')
  ctx.fillStyle = disque
  ctx.fill()
  if (peinture) {
    ctx.save()
    ctx.clip()
    ctx.drawImage(peinture, cx - 128, cy - 128, 256, 256)
    ctx.restore()
  }
  ctx.lineWidth = 8
  ctx.strokeStyle = OR
  ctx.stroke()
  ctx.textBaseline = 'middle'
  if (peinture) {
    // Rien par-dessus la peinture.
  } else if (d.emoji) {
    ctx.font = `150px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', ${SANS}`
    ctx.fillText(d.emoji, cx, cy + 8)
  } else {
    ctx.fillStyle = OR_VIF
    ctx.font = `600 160px ${SERIF}`
    ctx.fillText(Array.from(d.prenom)[0]?.toUpperCase() ?? '★', cx, cy + 6)
  }
  ctx.textBaseline = 'alphabetic'

  // Son prénom, et l'année en grand, dorée.
  ctx.fillStyle = '#ffffff'
  ajuste(ctx, d.prenom, L - 240, 92, t => `600 ${t}px ${SERIF}`)
  ctx.fillText(d.prenom, L / 2, 540)
  const annee = ctx.createLinearGradient(0, 580, 0, 770)
  annee.addColorStop(0, '#fff3d6')
  annee.addColorStop(0.6, OR)
  annee.addColorStop(1, '#a77b2f')
  ctx.fillStyle = annee
  ctx.font = `600 220px ${SERIF}`
  ctx.fillText(String(d.annee), L / 2, 760)

  // La personnalité, dans sa carte à la couleur de sa rareté.
  const carte = { x: 110, y: 815, l: L - 220, h: 360 }
  rectangleArrondi(ctx, carte.x, carte.y, carte.l, carte.h, 44)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = d.personnalite.couleur
  ctx.shadowColor = d.personnalite.couleur
  ctx.shadowBlur = 34
  ctx.stroke()
  ctx.shadowBlur = 0
  ctx.font = `110px 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', ${SANS}`
  ctx.fillStyle = '#ffffff'
  ctx.textBaseline = 'middle'
  ctx.fillText(d.personnalite.emoji, L / 2, carte.y + 88)
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = OR_VIF
  // Son nom sur une ligne s'il tient à 64 px au moins, sinon sur deux, plus petit.
  const tailleDuNom = ajuste(ctx, d.personnalite.nom, carte.l - 80, 76, t => `600 ${t}px ${SERIF}`, 64)
  ctx.font = `600 ${tailleDuNom}px ${SERIF}`
  const lignes = enLignes(ctx, d.personnalite.nom, carte.l - 80)
  const interligne = tailleDuNom * 0.95
  lignes.forEach((ligne, i) => ctx.fillText(ligne, L / 2, carte.y + 215 + i * interligne - ((lignes.length - 1) * interligne) / 2))
  if (d.personnalite.rarete) {
    ctx.fillStyle = d.personnalite.couleur
    ajuste(ctx, d.personnalite.rarete, carte.l - 80, 38, t => `800 ${t}px ${SANS}`)
    ctx.fillText(d.personnalite.rarete, L / 2, carte.y + carte.h - 40)
  }

  // Ses chiffres, en deux colonnes, au-dessus de la marque du pied.
  const colonnes = [L / 2 - 225, L / 2 + 225]
  d.chiffres.slice(0, 6).forEach((c, i) => {
    const x = colonnes[i % 2]
    const y = 1260 + Math.floor(i / 2) * 158
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)'
    ctx.font = `800 26px ${SANS}`
    espace(ctx, 4)
    ctx.fillText(c.titre.toUpperCase(), x, y)
    espace(ctx, 0)
    ctx.fillStyle = '#ffffff'
    ajuste(ctx, c.valeur, 400, 64, t => `600 ${t}px ${SERIF}, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji'`, 36)
    ctx.fillText(c.valeur, x, y + 66)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ajuste(ctx, c.sous, 400, 30, t => `500 ${t}px ${SANS}`, 22)
    ctx.fillText(c.sous, x, y + 108)
  })

  // Au pied, la marque.
  ctx.fillStyle = OR
  ctx.font = `600 64px ${SERIF}`
  ctx.fillText('FiestApp', L / 2, H - 100)
}

/** L'affiche en fichier PNG, prête à partager ou à enregistrer. */
export function enFichier(canvas: HTMLCanvasElement, annee: number): Promise<File> {
  return new Promise((ok, non) =>
    canvas.toBlob(blob => {
      if (!blob) return non(new Error('L’affiche ne s’est pas dessinée.'))
      ok(new File([blob], `mon-annee-${annee}.png`, { type: 'image/png' }))
    }, 'image/png'),
  )
}
