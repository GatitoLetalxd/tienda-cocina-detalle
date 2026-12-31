import type { Product, ProductVariant } from './types';

export interface SearchResult {
  product: Product;
  score: number;
  matchedVariant: ProductVariant | null;
}

export interface HighlightSegment {
  text: string;
  match: boolean;
}

export const POPULAR_SEARCHES = [
  'Asaderas',
  'Chops en caja',
  'Tazas',
  'Vasos Cristar',
  'Bowls',
  'Florero',
  'Chanchera',
  'Copitas',
] as const;

const RECENT_SEARCHES_KEY = 'cocina_detalle_recent_searches_v1';
const MAX_RECENT_SEARCHES = 5;

const SPANISH_STOP_WORDS = new Set([
  'de',
  'del',
  'la',
  'el',
  'los',
  'las',
  'para',
  'con',
  'en',
  'por',
  'un',
  'una',
  'unos',
  'unas',
  'y',
  'o',
  'a',
  'al',
  'x',
]);

interface QueryExpansion {
  terms: string[];
  isTypo?: boolean;
}

const QUERY_EXPANSIONS: Record<string, QueryExpansion> = {
  // Common spelling and phonetic corrections (high weight)
  azadera: { terms: ['asadera'], isTypo: true },
  azaderas: { terms: ['asadera'], isTypo: true },
  tasa: { terms: ['taza'], isTypo: true },
  tasas: { terms: ['taza'], isTypo: true },
  tacita: { terms: ['taza'], isTypo: true },
  tacitas: { terms: ['taza'], isTypo: true },
  bazo: { terms: ['vaso'], isTypo: true },
  bazos: { terms: ['vaso'], isTypo: true },
  vasito: { terms: ['vaso'], isTypo: true },
  vasitos: { terms: ['vaso'], isTypo: true },
  chopp: { terms: ['chop', 'jarro'], isTypo: true },
  chopps: { terms: ['chop', 'jarro'], isTypo: true },
  shop: { terms: ['chop', 'jarro'], isTypo: true },
  chopero: { terms: ['chop', 'jarro'], isTypo: true },
  choperos: { terms: ['chop', 'jarro'], isTypo: true },
  chancheria: { terms: ['chanchera'], isTypo: true },
  chanchero: { terms: ['chanchera'], isTypo: true },
  cajachina: { terms: ['chanchera'], isTypo: true },
  bol: { terms: ['bowl'], isTypo: true },
  bols: { terms: ['bowl'], isTypo: true },
  bolw: { terms: ['bowl'], isTypo: true },
  boul: { terms: ['bowl'], isTypo: true },
  cristal: { terms: ['vidrio', 'cristar'], isTypo: true },
  jara: { terms: ['jarra'], isTypo: true },
  jaras: { terms: ['jarra'], isTypo: true },
  jarron: { terms: ['florero'], isTypo: true },
  jarrones: { terms: ['florero'], isTypo: true },
  copa: { terms: ['copita', 'shot'], isTypo: true },
  copas: { terms: ['copita', 'shot'], isTypo: true },

  // Everyday use-case synonyms (medium weight)
  bandeja: { terms: ['asadera', 'chanchera', 'bandeja'] },
  bandejas: { terms: ['asadera', 'chanchera', 'bandeja'] },
  charola: { terms: ['asadera', 'chanchera', 'bandeja'] },
  fuente: { terms: ['asadera', 'chanchera', 'bandeja'] },
  fuentes: { terms: ['asadera', 'chanchera', 'bandeja'] },
  horno: { terms: ['asadera', 'chanchera', 'horno'] },
  hornear: { terms: ['asadera', 'chanchera', 'horno'] },
  rostizar: { terms: ['asadera', 'chanchera', 'horno'] },
  pavo: { terms: ['asadera', 'chanchera', 'horno'] },
  chancho: { terms: ['asadera', 'chanchera', 'horno'] },
  lasana: { terms: ['asadera', 'chanchera', 'horno'] },
  lasagna: { terms: ['asadera', 'chanchera', 'horno'] },
  molde: { terms: ['asadera', 'chanchera', 'horno'] },
  pastel: { terms: ['asadera', 'chanchera', 'horno'] },
  queque: { terms: ['asadera', 'chanchera', 'horno'] },
  torta: { terms: ['asadera', 'chanchera', 'horno'] },
  parrilla: { terms: ['chanchera', 'asadera'] },
  asado: { terms: ['chanchera', 'asadera'] },
  china: { terms: ['chanchera', 'asadera'] },
  cerveza: { terms: ['chop', 'jarro', 'cerveza'] },
  chela: { terms: ['chop', 'jarro', 'cerveza'] },
  cervecero: { terms: ['chop', 'jarro', 'cerveza'] },
  tarro: { terms: ['chop', 'jarro', 'cerveza'] },
  tarros: { terms: ['chop', 'jarro', 'cerveza'] },
  vino: { terms: ['copita', 'shot', 'vino'] },
  brindis: { terms: ['copita', 'shot', 'vino'] },
  licor: { terms: ['copita', 'shot', 'vino'] },
  pisco: { terms: ['copita', 'shot', 'vino'] },
  tequila: { terms: ['copita', 'shot', 'vino'] },
  trago: { terms: ['copita', 'shot', 'vino'] },
  regalo: { terms: ['caja', 'regalar', 'regalo', 'ventana', 'set'] },
  regalar: { terms: ['caja', 'regalar', 'regalo', 'ventana', 'set'] },
  obsequio: { terms: ['caja', 'regalar', 'regalo', 'ventana', 'set'] },
  detalle: { terms: ['caja', 'regalar', 'regalo', 'ventana', 'set'] },
  presente: { terms: ['caja', 'regalar', 'regalo', 'ventana', 'set'] },
  papa: { terms: ['padre', 'papa'] },
  padre: { terms: ['padre', 'papa'] },
  padres: { terms: ['padre', 'papa'] },
  profe: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  profesor: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  profesora: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  maestro: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  maestra: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  docente: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  profesion: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  profesiones: { terms: ['profe', 'profesor', 'profesora', 'maestros', 'profesiones'] },
  cafe: { terms: ['taza', 'cafe', 'ceramica', 'platito'] },
  desayuno: { terms: ['taza', 'cafe', 'ceramica', 'platito'] },
  te: { terms: ['taza', 'cafe', 'ceramica', 'platito'] },
  capuchino: { terms: ['taza', 'cafe', 'ceramica', 'platito'] },
  chocolate: { terms: ['taza', 'cafe', 'ceramica', 'platito'] },
  sublimar: { terms: ['taza', 'cafe', 'ceramica', 'platito'] },
  personalizar: { terms: ['taza', 'cafe', 'ceramica', 'platito'] },
  agua: { terms: ['jarra', 'vaso', 'jarro', 'decantador'] },
  jugo: { terms: ['jarra', 'vaso', 'jarro', 'decantador'] },
  limonada: { terms: ['jarra', 'vaso', 'jarro', 'decantador'] },
  refresco: { terms: ['jarra', 'vaso', 'jarro', 'decantador'] },
  chicha: { terms: ['jarra', 'vaso', 'jarro', 'decantador'] },
  botella: { terms: ['jarra', 'vaso', 'jarro', 'decantador'] },
  pichel: { terms: ['jarra', 'vaso', 'jarro', 'decantador'] },
  guardar: { terms: ['frasco', 'hermetica'] },
  envase: { terms: ['frasco', 'hermetica'] },
  pote: { terms: ['frasco', 'hermetica'] },
  especias: { terms: ['frasco', 'hermetica'] },
  granos: { terms: ['frasco', 'hermetica'] },
  azucar: { terms: ['frasco', 'hermetica'] },
  hermetico: { terms: ['frasco', 'hermetica'] },
  tapa: { terms: ['frasco', 'hermetica'] },
  ensalada: { terms: ['bowl', 'ensaladera'] },
  ensaladera: { terms: ['bowl', 'ensaladera'] },
  fruta: { terms: ['bowl', 'ensaladera'] },
  postre: { terms: ['bowl', 'ensaladera'] },
  helado: { terms: ['bowl', 'ensaladera'] },
  gelatina: { terms: ['bowl', 'ensaladera'] },
  tazon: { terms: ['bowl', 'ensaladera'] },
  tazones: { terms: ['bowl', 'ensaladera'] },
  decorar: { terms: ['florero', 'decoracion'] },
  decoracion: { terms: ['florero', 'decoracion'] },
  flores: { terms: ['florero', 'decoracion'] },
  mesa: { terms: ['florero', 'decoracion'] },
  centro: { terms: ['florero', 'decoracion'] },
  adorno: { terms: ['florero', 'decoracion'] },
  acero: { terms: ['acero', 'asadera', 'chanchera'] },
  inoxidable: { terms: ['acero', 'asadera', 'chanchera'] },
  inox: { terms: ['acero', 'asadera', 'chanchera'] },
  metal: { terms: ['acero', 'asadera', 'chanchera'] },
  juego: { terms: ['set', 'caja'] },
  pack: { terms: ['set', 'caja'] },
  docena: { terms: ['docena', 'cristar'] },
  mayor: { terms: ['docena', 'cristar'] },
};

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/×/g, 'x')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function stemSpanish(token: string): string {
  if (token.length < 4) return token;
  if (token.endsWith('ces') && token.length >= 5) {
    return `${token.slice(0, -3)}z`;
  }
  if (/([lrndjz])es$/.test(token) && token.length >= 5) {
    return token.slice(0, -2);
  }
  if (token.endsWith('s') && !token.endsWith('ss') && !token.endsWith('is')) {
    return token.slice(0, -1);
  }
  return token;
}

function isNumericOrDimension(token: string): boolean {
  return /^\d+(?:x\d+)*(?:ml|l|cm|mm)?$/.test(token);
}

function extractIndexTokens(text: string): string[] {
  const norm = normalizeSearchText(text);
  if (!norm) return [];
  const tokenSet = new Set(norm.split(' ').filter(Boolean));

  // Index compact dimension and capacity forms (e.g., "36 × 27 × 7" -> "36x27", "36x27x7", "420 ml" -> "420ml")
  const dimPattern = /\b(\d+)\s*x\s*(\d+)(?:\s*x\s*(\d+))?\b/g;
  for (const match of norm.matchAll(dimPattern)) {
    const [, a, b, c] = match;
    tokenSet.add(`${a}x${b}`);
    if (c) {
      tokenSet.add(`${a}x${b}x${c}`);
    }
  }
  const unitPattern = /\b(\d+)\s*(ml|l|cm|mm)\b/g;
  for (const match of norm.matchAll(unitPattern)) {
    tokenSet.add(`${match[1]}${match[2]}`);
  }

  return Array.from(tokenSet);
}

function extractQueryTokens(query: string): string[] {
  const compactNorm = normalizeSearchText(query)
    .replace(/\b(\d+)\s+x\s+(\d+)\s+x\s+(\d+)\b/g, '$1x$2x$3')
    .replace(/\b(\d+)\s+x\s+(\d+)\b/g, '$1x$2')
    .replace(/\b(\d+)\s+(ml|l|cm|mm)\b/g, '$1$2');
  if (!compactNorm) return [];
  const rawTokens = compactNorm.split(' ').filter(Boolean);
  if (rawTokens.length <= 1) return rawTokens;
  const filtered = rawTokens.filter((t) => !SPANISH_STOP_WORDS.has(t));
  return filtered.length > 0 ? filtered : rawTokens;
}

function damerauLevenshtein(a: string, b: string, maxDist: number): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () => new Array<number>(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[lenA][lenB];
}

type MatchKind = 'exact_or_prefix' | 'sub_stem_typo' | 'fuzzy' | 'synonym' | null;

function matchTermAgainstTokens(term: string, tokens: string[]): MatchKind {
  const termStem = stemSpanish(term);
  for (const tok of tokens) {
    if (tok === term || (term.length >= 2 && tok.startsWith(term))) {
      return 'exact_or_prefix';
    }
  }
  for (const tok of tokens) {
    if (term.length >= 3 && tok.includes(term)) {
      return 'sub_stem_typo';
    }
    if (termStem.length >= 3) {
      const tokStem = stemSpanish(tok);
      if (tokStem === termStem || tokStem.startsWith(termStem)) {
        return 'sub_stem_typo';
      }
    }
  }
  return null;
}

function scoreTokenInTokens(
  queryToken: string,
  tokens: string[],
  allowFuzzy: boolean
): MatchKind {
  if (tokens.length === 0) return null;

  // 1. Direct exact/prefix/substring/stem match
  const direct = matchTermAgainstTokens(queryToken, tokens);
  if (direct) return direct;

  // 2. Check query expansions (typo corrections and synonyms)
  const stem = stemSpanish(queryToken);
  const expansion = QUERY_EXPANSIONS[queryToken] ?? QUERY_EXPANSIONS[stem];
  if (expansion) {
    for (const expandedTerm of expansion.terms) {
      const expMatch = matchTermAgainstTokens(expandedTerm, tokens);
      if (expMatch) {
        return expansion.isTypo ? 'sub_stem_typo' : 'synonym';
      }
    }
  }

  // 3. Bounded Damerau-Levenshtein fuzzy match (skip short/numeric/stop words to prevent collisions like "papa" -> "para"/"tapa")
  if (allowFuzzy && queryToken.length >= 5 && !isNumericOrDimension(queryToken)) {
    const maxDist = queryToken.length >= 7 ? 2 : 1;
    for (const tok of tokens) {
      if (tok.length < 5 || isNumericOrDimension(tok) || SPANISH_STOP_WORDS.has(tok)) continue;
      if (damerauLevenshtein(queryToken, tok, maxDist) <= maxDist) {
        return 'fuzzy';
      }
      if (stem.length >= 5) {
        const tokStem = stemSpanish(tok);
        if (tokStem.length >= 5 && damerauLevenshtein(stem, tokStem, maxDist) <= maxDist) {
          return 'fuzzy';
        }
      }
    }
  }

  return null;
}

const MATCH_KIND_RANK: Record<Exclude<MatchKind, null>, number> = {
  exact_or_prefix: 4,
  sub_stem_typo: 3,
  fuzzy: 2,
  synonym: 1,
};

function fieldScore(
  kind: MatchKind,
  weights: [exact: number, subOrTypo: number, fuzzy: number, synonym: number]
): number {
  if (!kind) return 0;
  switch (kind) {
    case 'exact_or_prefix':
      return weights[0];
    case 'sub_stem_typo':
      return weights[1];
    case 'fuzzy':
      return weights[2];
    case 'synonym':
      return weights[3];
  }
}

export function searchProducts(products: Product[], query: string): SearchResult[] {
  const normQuery = normalizeSearchText(query);
  if (!normQuery) {
    return products.map((product) => ({ product, score: 0, matchedVariant: null }));
  }

  const queryTokens = extractQueryTokens(query);
  if (queryTokens.length === 0) {
    return products.map((product) => ({ product, score: 0, matchedVariant: null }));
  }

  const results: SearchResult[] = [];

  for (const product of products) {
    const normName = normalizeSearchText(product.name);
    const nameTokens = extractIndexTokens(product.name);
    const skuDimTokens = extractIndexTokens(`${product.sku} ${product.dimensions_label}`);
    const categoryTokens = extractIndexTokens(product.category_name ?? '');
    const metaTokens = extractIndexTokens(
      `${product.subtitle} ${product.material} ${product.presentation}`
    );
    const descTokens = extractIndexTokens(product.description);
    const variantIndexes = product.variants.map((variant) => ({
      variant,
      tokens: extractIndexTokens(`${variant.label} ${variant.dimensions_label} ${variant.sku}`),
    }));

    let totalScore = normName.includes(normQuery) ? 120 : 0;
    let allMatched = true;
    const variantScores = new Map<number, number>();

    for (const qToken of queryTokens) {
      const nameMatch = scoreTokenInTokens(qToken, nameTokens, true);
      const skuDimMatch = scoreTokenInTokens(qToken, skuDimTokens, false);
      const categoryMatch = scoreTokenInTokens(qToken, categoryTokens, true);
      const metaMatch = scoreTokenInTokens(qToken, metaTokens, true);
      const descMatch = scoreTokenInTokens(qToken, descTokens, true);

      let bestVariantMatch: MatchKind = null;
      for (const vIdx of variantIndexes) {
        const vMatch = scoreTokenInTokens(qToken, vIdx.tokens, true);
        if (vMatch) {
          const pts = fieldScore(vMatch, [40, 30, 18, 12]);
          variantScores.set(vIdx.variant.id, (variantScores.get(vIdx.variant.id) ?? 0) + pts);
          if (!bestVariantMatch || MATCH_KIND_RANK[vMatch] > MATCH_KIND_RANK[bestVariantMatch]) {
            bestVariantMatch = vMatch;
          }
        }
      }

      const tokenScore =
        fieldScore(nameMatch, [48, 34, 22, 14]) +
        fieldScore(bestVariantMatch, [40, 30, 18, 12]) +
        fieldScore(skuDimMatch, [30, 20, 0, 0]) +
        fieldScore(categoryMatch, [24, 16, 10, 10]) +
        fieldScore(metaMatch, [16, 10, 6, 6]) +
        fieldScore(descMatch, [8, 5, 3, 3]);

      if (tokenScore === 0) {
        allMatched = false;
        break;
      }
      totalScore += tokenScore;
    }

    if (!allMatched) continue;

    let matchedVariant: ProductVariant | null = null;
    let bestVariantPts = 0;
    for (const variant of product.variants) {
      const pts = variantScores.get(variant.id) ?? 0;
      if (pts > bestVariantPts) {
        bestVariantPts = pts;
        matchedVariant = variant;
      }
    }

    totalScore += product.is_featured ? 2 : 0;
    results.push({ product, score: totalScore, matchedVariant });
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.product.sort_order - b.product.sort_order;
  });

  return results;
}

export function getSearchThumb(product: Product, matchedVariant: ProductVariant | null): string {
  const variantImg = matchedVariant
    ? product.images.find((img) => img.variant_id === matchedVariant.id)
    : undefined;
  const primaryImg = variantImg ?? product.images.find((img) => img.is_primary) ?? product.images[0];
  return primaryImg?.url_thumb ?? '';
}

function buildNormalizedCharMap(text: string): { norm: string; starts: number[]; ends: number[] } {
  let norm = '';
  const starts: number[] = [];
  const ends: number[] = [];

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const clean = ch
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/×/g, 'x');
    for (let j = 0; j < clean.length; j++) {
      norm += clean[j];
      starts.push(i);
      ends.push(i + 1);
    }
  }

  return { norm, starts, ends };
}

export function getHighlightSegments(text: string, query: string): HighlightSegment[] {
  const qTokens = extractQueryTokens(query);
  if (!text || qTokens.length === 0) {
    return [{ text, match: false }];
  }

  // Collect raw tokens plus typo-corrected forms (so "azadera" highlights "Asadera")
  const needles = new Set<string>();
  for (const tok of qTokens) {
    if (tok.length >= 2) {
      needles.add(tok);
      const compactMatch = tok.match(/^(\d+)x(\d+)(?:x(\d+))?$/);
      if (compactMatch) {
        needles.add(`${compactMatch[1]} x ${compactMatch[2]}`);
        needles.add(compactMatch[1]);
        needles.add(compactMatch[2]);
        if (compactMatch[3]) needles.add(compactMatch[3]);
      }
      const expansion = QUERY_EXPANSIONS[tok] ?? QUERY_EXPANSIONS[stemSpanish(tok)];
      if (expansion?.isTypo) {
        for (const t of expansion.terms) {
          if (t.length >= 2) needles.add(t);
        }
      }
    }
  }

  if (needles.size === 0) {
    return [{ text, match: false }];
  }

  const { norm, starts, ends } = buildNormalizedCharMap(text);
  const intervals: Array<[number, number]> = [];

  for (const needle of needles) {
    let from = 0;
    while (from < norm.length) {
      const idx = norm.indexOf(needle, from);
      if (idx === -1) break;
      const startOrig = starts[idx];
      const endOrig = ends[idx + needle.length - 1];
      if (startOrig !== undefined && endOrig !== undefined) {
        intervals.push([startOrig, endOrig]);
      }
      from = idx + Math.max(1, needle.length);
    }
  }

  if (intervals.length === 0) {
    return [{ text, match: false }];
  }

  intervals.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: Array<[number, number]> = [intervals[0]];
  for (let i = 1; i < intervals.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = intervals[i];
    if (curr[0] <= prev[1]) {
      prev[1] = Math.max(prev[1], curr[1]);
    } else {
      merged.push([curr[0], curr[1]]);
    }
  }

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), match: false });
    }
    segments.push({ text: text.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), match: false });
  }
  return segments;
}

export function loadRecentSearches(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim().length >= 2)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function saveRecentSearch(query: string): string[] {
  const clean = query.trim();
  if (clean.length < 2) {
    return loadRecentSearches();
  }
  const normClean = normalizeSearchText(clean);
  if (!normClean) return loadRecentSearches();

  const current = loadRecentSearches();
  const next = [
    clean,
    ...current.filter((item) => normalizeSearchText(item) !== normClean),
  ].slice(0, MAX_RECENT_SEARCHES);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private browsing errors
  }
  return next;
}

export function clearRecentSearches(): void {
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore storage errors
  }
}
