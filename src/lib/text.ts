/**
 * Search normalization shared by global search, filters, and highlighting.
 * Folds case and Latin accents (é → e) and normalizes common Arabic letter variants
 * so "reseaux", "Réseaux" and "الشبكات" / "الشبكات" style queries behave predictably.
 */
const COMBINING_MARKS = /[\u0300-\u036f]/g
const ARABIC_MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g
const SEPARATORS = /[\s\-–—_/\\.,:;'’"«»()[\]{}!?]/

function normalizeChar(ch: string): string {
  if (SEPARATORS.test(ch)) return ' '
  return ch
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(ARABIC_MARKS, '')
    .toLowerCase()
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
}

export function normalize(text: string): string {
  let out = ''
  for (const ch of text) out += normalizeChar(ch)
  return out.replace(/\s+/g, ' ').trim()
}

export function tokenize(query: string): string[] {
  return normalize(query).split(' ').filter(Boolean)
}

/** Normalized string plus, for every normalized character, the index of its source character. */
function normalizeWithMap(text: string): { norm: string; map: number[] } {
  let norm = ''
  const map: number[] = []
  let index = 0
  for (const ch of text) {
    const piece = normalizeChar(ch)
    for (let i = 0; i < piece.length; i++) map.push(index)
    norm += piece
    index += ch.length
  }
  map.push(index)
  return { norm, map }
}

export function highlightRanges(text: string, tokens: string[]): Array<[number, number]> {
  if (!tokens.length || !text) return []
  const { norm, map } = normalizeWithMap(text)
  const ranges: Array<[number, number]> = []
  for (const token of tokens) {
    let from = norm.indexOf(token)
    while (from !== -1) {
      const start = map[from]
      const lastSource = map[from + token.length - 1]
      const end = lastSource + (text.codePointAt(lastSource)! > 0xffff ? 2 : 1)
      ranges.push([start, end])
      from = norm.indexOf(token, from + token.length)
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged: Array<[number, number]> = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push([...range])
  }
  return merged
}
