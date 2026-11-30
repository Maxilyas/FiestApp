// La faute de frappe, une seule règle pour ce qui se tape : le nom des Indices
// du Cabinet (`proches`, `shared/cabinet/jeux/indices.ts`) et la réponse d'une
// devinette du puits (`juger`, `server/src/core/secretsDuPuits/devinette.ts`),
// qui l'a reprise le 30 novembre 2026 (« prends exemple sur le Cabinet », le
// propriétaire). Chacun dit à partir de combien de lettres elle se pardonne :
// ici, seulement ce qu'est une faute.

/**
 * Une faute de frappe au plus entre deux mots : une lettre changée, oubliée,
 * ajoutée, ou deux voisines inversées (« Volatire »). Deux inversées sont un
 * seul geste du doigt : comptées pour deux fautes, elles refusaient la plus
 * commune des fautes au téléphone.
 */
export function uneFauteAuPlus(a: string, b: string): boolean {
  if (a.length === b.length) {
    const ecarts: number[] = []
    for (let i = 0; i < a.length && ecarts.length <= 2; i++) if (a[i] !== b[i]) ecarts.push(i)
    if (ecarts.length <= 1) return true
    const [i, j] = ecarts
    return ecarts.length === 2 && j === i + 1 && a[i] === b[j] && a[j] === b[i]
  }
  if (Math.abs(a.length - b.length) !== 1) return false
  const [court, long] = a.length < b.length ? [a, b] : [b, a]
  // Le premier écart est la lettre en trop du plus long : le reste doit suivre, décalé d'une.
  let i = 0
  while (i < court.length && court[i] === long[i]) i++
  for (let k = i; k < court.length; k++) if (court[k] !== long[k + 1]) return false
  return true
}
