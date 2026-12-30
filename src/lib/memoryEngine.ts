import type { MemoryEntry, MemorySearchResult } from '../types.ts';

// Multilingual stopwords (English, Assamese, Hindi, Roman Axomiya, Hinglish)
const STOPWORDS = new Set([
  // English
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'of', 'to', 'in', 'on', 'at', 'by', 'for', 'with', 'about', 'against',
  'between', 'into', 'through', 'during', 'before', 'after', 'from', 'up',
  'down', 'and', 'or', 'but', 'if', 'as', 'do', 'does', 'did', 'have', 'has',
  'had', 'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might',
  'me', 'my', 'you', 'your', 'please', 'tell', 'give', 'explain', 'what',
  'which', 'who', 'whom', 'that', 'this', 'these', 'those', 'it', 'its',
  'just', 'very', 'really', 'some', 'any', 'how', 'why', 'when', 'where',
  // Assamese native
  'কি', 'হয়', 'হয়', 'আছে', 'আৰু', 'এই', 'সেই', 'নে', 'মই', 'তুমি',
  'আপুনি', 'মোৰ', 'তোমাৰ', 'আপোনাৰ', 'মোক', 'তোমাক', 'তাক', 'এটা', 'এটি',
  'বুলি', 'কৰি', 'হৈছে', 'কৰা', 'দিয়া', 'দিয়া', 'কোৱা', 'কোন', 'কেতিয়া',
  // Hindi native
  'है', 'हैं', 'था', 'थे', 'थी', 'का', 'की', 'के', 'को', 'में', 'पर', 'से',
  'और', 'या', 'भी', 'यह', 'वह', 'ये', 'वे', 'एक', 'कुछ', 'कोई', 'मेरा',
  'मेरी', 'मेरे', 'मुझे', 'तुम', 'आप', 'आपका', 'तुम्हारा', 'कृपया', 'बताओ',
  'बताएं', 'क्या', 'क्यों', 'कब', 'कहाँ', 'कौन',
  // Roman Axomiya & Hinglish
  'ki', 'hoi', 'ase', 'asa', 'aru', 'moi', 'tumi', 'apuni', 'mor', 'tumar',
  'apunar', 'eta', 'kiba', 'kowa', 'kova', 'diya', 'bujai', 'sun', 'neki',
  'hai', 'hain', 'ka', 'ke', 'ko', 'mein', 'se', 'aur', 'kya', 'mera', 'meri',
  'mujhe', 'aap', 'aapka', 'batao', 'btao', 'kro', 'karo', 'kuch', 'woh', 'yeh',
]);

const RE_SCRIPT_BN_AS = /[\u0980-\u09FF]/;
const RE_SCRIPT_AS_ONLY = /[\u09F0\u09F1]/;
const RE_SCRIPT_DEVANAGARI = /[\u0900-\u097F]/;
const RE_SCRIPT_GURMUKHI = /[\u0A00-\u0A7F]/;

const RE_AS_ROMAN =
  /\b(ki korisa|ki korise|tumi ki|tumar naam|mor naam|apunar naam|kenekua|moi bhal|bhal asu|ghorote|ghoroloi|khobor|kova|kowa|bujai diya|koribo|parim|hobo ne|asomiya|axomiya|nomoskar|dhonyobad)\b/i;
const RE_HI_ROMAN =
  /\b(kaise ho|kaisi ho|kya hai|kya haal|mujhe batao|mera naam|meri|aapka|tumhara|shukriya|dhanyawad|samjhao|batao|theek|accha)\b/i;

const RE_PUNCT = /[^\p{L}\p{N}\s]+/gu;
const RE_NUMBERS = /\p{N}+/gu;

const NEGATION_WORDS = new Set([
  'no', 'not', 'never', 'none', 'nothing', 'neither', 'without', 'cant', 'cannot',
  'dont', 'doesnt', 'didnt', 'isnt', 'arent', 'wasnt', 'werent', 'wont', 'wouldnt',
  'নহয়', 'নহয়', 'নাই', 'নোৱাৰো', 'নকৰিবা',
  'नहीं', 'नही', 'ना', 'मत', 'बिना',
  'nahi', 'nahin', 'na', 'nohoi', 'nai',
]);

const TRIVIAL_QUERIES = new Set([
  'hi', 'hii', 'hiii', 'hello', 'hey', 'hola', 'yo',
  'yes', 'no', 'ok', 'okay', 'sure', 'thanks', 'thank you', 'thx', 'ty',
  'bye', 'good', 'great', 'nice', 'cool', 'fine', 'done', 'stop', 'more',
  'continue', 'again', 'repeat', 'why', 'how', 'what', 'explain', 'next',
  'tell me more', 'explain more', 'go on', 'elaborate', 'same',
  'হয়', 'হয়', 'নহয়', 'নহয়', 'ঠিক আছে', 'ভাল', 'ধন্যবাদ', 'আৰু কোৱা', 'নমস্কাৰ',
  'हां', 'हाँ', 'नहीं', 'ठीक है', 'अच्छा', 'धन्यवाद', 'शुक्रिया', 'और बताओ', 'नमस्ते',
  'haan', 'nahi', 'accha', 'theek', 'theek hai', 'shukriya', 'dhanyawad',
  'nomoskar', 'dhonyobad', 'bhal', 'aru kowa', 'kotha',
]);

const RE_TIME_SENSITIVE =
  /\b(today|today's|todays|tomorrow|yesterday|tonight|now|right now|current|currently|latest|breaking|news|weather|temperature|forecast|rain|humidity|stock|share price|bitcoin|crypto|price|exchange rate|score|live score|match today|what time|what date|what day|this morning|this evening|this week|this month|this year|trending|recent)\b|আজি|আজিৰ|কাইলৈ|কালি|এতিয়া|এতিয়া|বতৰ|খবৰ|বাতৰি|সময়|সময়|তাৰিখ|দাম|বজাৰ|आज|कल|अभी|मौसम|तापमान|खबर|समाचार|समय|तारीख|दाम|भाव|লাইভ|\b(aaji|aji|aaj|abhi|mausam|botor|khobor|tarikh)\b/i;

const RE_CONTEXT_DEPENDENT =
  /^(it|that|this|they|them|those|these|he|she|his|her|its|their|summarize|translate|rewrite|shorten|expand|fix|debug|continue|elaborate|give example|explain that|explain this|tell me more|make it|do it|convert it|say that|repeat that)\b|\b(that answer|previous message|above text|this text|this code|this error|this image|this photo|it shorter|it simpler)\b|^(সেইটো|এইটো|ইয়াক|তাক|তাৰ|আকৌ|আৰু|वह|यह|इसे|उसका|इसका|फिर से|और)\b/i;

const RE_SECRET_CONTENT =
  /\b(password|passcode|pin code|otp|cvv|secret key|api key|private key|credit card|debit card|bank account|routing number|ssn|aadhaar|aadhar|pan number|bearer|token)\b/i;

const RE_ERROR_ANSWER =
  /^(no response received|could not reach|rate limit or quota reached|gemini api key is missing|connection to .+ timed out|unexpected error|streaming request failed|request to .+ timed out)/i;

export function normalizeText(raw: string): string {
  return String(raw || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(RE_PUNCT, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function detectMemoryLanguage(text: string, hintLang?: string): string {
  const clean = String(text || '').trim();
  if (hintLang === 'tri') return 'tri';
  if (!clean) return hintLang && hintLang !== 'auto' ? hintLang.slice(0, 2) : 'en';
  if (RE_SCRIPT_BN_AS.test(clean)) {
    if (RE_SCRIPT_AS_ONLY.test(clean) || hintLang === 'as-IN') return 'as';
    if (hintLang === 'bn-IN') return 'bn';
    return 'as';
  }
  if (RE_SCRIPT_DEVANAGARI.test(clean)) {
    if (hintLang === 'mr-IN') return 'mr';
    if (hintLang === 'ne-IN') return 'ne';
    return 'hi';
  }
  if (RE_SCRIPT_GURMUKHI.test(clean)) return 'pa';
  if (RE_AS_ROMAN.test(clean) || hintLang === 'as-IN') return 'roman-as';
  if (RE_HI_ROMAN.test(clean) || hintLang === 'hi-IN') return 'roman-hi';
  return 'en';
}

export function tokenize(raw: string): string[] {
  const norm = normalizeText(raw);
  if (!norm) return [];
  const parts = norm.split(' ');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    // Keep meaningful short tokens (digits or non-stopword 2+ char words)
    if (part.length < 2 && !/\p{N}/u.test(part)) continue;
    if (STOPWORDS.has(part)) continue;
    if (seen.has(part)) continue;
    seen.add(part);
    out.push(part);
    if (out.length >= 40) break;
  }
  return out;
}

function buildCharTrigrams(norm: string): Set<string> {
  const padded = ` ${norm} `;
  const grams = new Set<string>();
  if (padded.length < 3) {
    if (norm) grams.add(norm);
    return grams;
  }
  const limit = Math.min(padded.length - 2, 180);
  for (let i = 0; i < limit; i += 1) {
    grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

function extractNumbers(norm: string): string[] {
  const matches = norm.match(RE_NUMBERS);
  return matches ? Array.from(new Set(matches)) : [];
}

function hasNegation(norm: string): boolean {
  const words = norm.split(' ');
  for (const w of words) {
    if (NEGATION_WORDS.has(w)) return true;
  }
  return false;
}

export function extractTags(question: string, answer: string, language: string): string[] {
  const tags: string[] = [];
  if (language) tags.push(language);
  const tokens = tokenize(`${question} ${answer.slice(0, 140)}`);
  for (const t of tokens) {
    if (t.length >= 3 && !tags.includes(t)) {
      tags.push(t);
    }
    if (tags.length >= 6) break;
  }
  return tags;
}

export function isQuerySensitive(text: string): boolean {
  return RE_SECRET_CONTENT.test(text);
}

export function isQueryCacheable(text: string, hasAttachments: boolean, messageCount: number): boolean {
  if (hasAttachments) return false;
  const trimmed = String(text || '').trim();
  if (trimmed.length < 4 || trimmed.length > 600) return false;
  const norm = normalizeText(trimmed);
  if (!norm || norm.length < 3) return false;
  if (TRIVIAL_QUERIES.has(norm)) return false;
  if (RE_TIME_SENSITIVE.test(trimmed)) return false;
  if (RE_SECRET_CONTENT.test(trimmed)) return false;
  // Multi-turn pronoun-heavy queries depend on immediate chat context
  if (messageCount > 1 && RE_CONTEXT_DEPENDENT.test(trimmed)) return false;
  // Pure math/code or very short ambiguous 1-word queries stay live unless pinned/exact
  const wordCount = norm.split(' ').filter(Boolean).length;
  if (wordCount === 1 && norm.length < 6) return false;
  return true;
}

export function isAnswerCacheable(answer: string): boolean {
  const trimmed = String(answer || '').trim();
  if (trimmed.length < 8) return false;
  if (RE_ERROR_ANSWER.test(trimmed)) return false;
  if (RE_SECRET_CONTENT.test(trimmed) && /\b(is|are|equals|:)\b/i.test(trimmed)) {
    // Allow explaining what a password/API key is, skip if it looks like storing a real secret value
    if (/[A-Za-z0-9_-]{24,}/.test(trimmed) || /\b\d{4,6}\b/.test(trimmed)) return false;
  }
  return true;
}

export function computeSimilarity(
  queryNorm: string,
  queryTokens: string[],
  queryGrams: Set<string>,
  queryNumbers: string[],
  queryNeg: boolean,
  entry: MemoryEntry
): number {
  const entryNorm = entry.normalizedQuestion || normalizeText(entry.question);
  if (!entryNorm || !queryNorm) return 0;
  if (queryNorm === entryNorm) return 1.0;

  const entryTokens = entry.tokens && entry.tokens.length > 0 ? entry.tokens : tokenize(entry.question);
  const entryTokenSet = new Set(entryTokens);

  // Token overlap (F1 / Dice coefficient gives balanced precision & recall)
  let tokenScore = 0;
  if (queryTokens.length > 0 && entryTokens.length > 0) {
    let exactHits = 0;
    let fuzzyHits = 0;
    for (const qt of queryTokens) {
      if (entryTokenSet.has(qt)) {
        exactHits += 1;
      } else if (qt.length >= 4) {
        // Prefix match for Assamese/Hindi suffixes (e.g., অসমৰ <-> অসম)
        for (const et of entryTokens) {
          if (et.length >= 4 && (et.startsWith(qt.slice(0, 4)) || qt.startsWith(et.slice(0, 4)))) {
            fuzzyHits += 0.65;
            break;
          }
        }
      }
    }
    const totalMatches = exactHits + fuzzyHits;
    tokenScore = (2 * totalMatches) / (queryTokens.length + entryTokens.length);
  }

  // Character trigram Jaccard similarity (handles spelling variations & scripts)
  const entryGrams = buildCharTrigrams(entryNorm);
  let gramHits = 0;
  for (const g of queryGrams) {
    if (entryGrams.has(g)) gramHits += 1;
  }
  const unionSize = queryGrams.size + entryGrams.size - gramHits;
  const gramScore = unionSize > 0 ? gramHits / unionSize : 0;

  // Weighted blend
  let score = tokenScore * 0.62 + gramScore * 0.38;

  // Guard 1: numbers mismatch (e.g., "2 + 2" vs "2 + 3" or "2024" vs "2026")
  const entryNumbers = extractNumbers(entryNorm);
  if (queryNumbers.length > 0 || entryNumbers.length > 0) {
    const sameNums =
      queryNumbers.length === entryNumbers.length &&
      queryNumbers.every((n) => entryNumbers.includes(n));
    if (!sameNums) {
      score *= 0.45;
    }
  }

  // Guard 2: negation mismatch
  if (queryNeg !== hasNegation(entryNorm)) {
    score *= 0.55;
  }

  // Length sanity guard (short query matching long paragraph-question shouldn't cache-hit)
  const lenRatio = Math.min(queryNorm.length, entryNorm.length) / Math.max(queryNorm.length, entryNorm.length);
  if (lenRatio < 0.45) {
    score *= 0.72;
  }

  return Math.max(0, Math.min(0.99, Number(score.toFixed(4))));
}

export function canAccountAccessEntry(
  entry: MemoryEntry,
  accountId: string,
  isFamilyMember: boolean,
  isHost: boolean
): boolean {
  if (entry.ownerId === accountId) return true;
  if (entry.scope === 'family' && isFamilyMember) return true;
  if (isHost && entry.scope === 'family') return true;
  return false;
}

export function findInstantCacheMatch(
  entries: MemoryEntry[],
  query: string,
  accountId: string,
  isFamilyMember: boolean,
  isHost: boolean,
  languageCode: string,
  replyScript: string,
  hasAttachments: boolean,
  messageCount: number
): MemorySearchResult | null {
  if (!isQueryCacheable(query, hasAttachments, messageCount)) return null;

  const queryNorm = normalizeText(query);
  const queryTokens = tokenize(query);
  const queryGrams = buildCharTrigrams(queryNorm);
  const queryNumbers = extractNumbers(queryNorm);
  const queryNeg = hasNegation(queryNorm);
  const queryLang = detectMemoryLanguage(query, languageCode);
  const effectiveScript = replyScript || 'match';

  let best: MemorySearchResult | null = null;

  for (const entry of entries) {
    if (entry.kind !== 'qa') continue;
    if (entry.cacheable === false) continue;
    if (!canAccountAccessEntry(entry, accountId, isFamilyMember, isHost)) continue;
    if (!entry.answer || !entry.answer.trim()) continue;

    // Language & script match guard so Assamese/Hindi/English/Tri replies stay faithful
    if (queryLang === 'tri' && entry.language !== 'tri') continue;
    if (queryLang !== 'tri' && entry.language === 'tri') continue;
    if (effectiveScript !== 'match' && entry.replyScript && entry.replyScript !== effectiveScript) continue;
    if (entry.language && entry.language !== queryLang) {
      // Allow roman-as/as mismatch only if not pinned strict
      const bothEnglish = entry.language === 'en' && queryLang === 'en';
      if (!bothEnglish) continue;
    }

    const score = computeSimilarity(queryNorm, queryTokens, queryGrams, queryNumbers, queryNeg, entry);
    if (score < 0.88) continue;

    // Prefer exact match, then owner's own entry, then higher score & usage
    const isExact: boolean = score === 1.0;
    const ownerBonus: number = entry.ownerId === accountId ? 0.01 : 0;
    const adjusted: number = score + ownerBonus + (entry.pinned ? 0.005 : 0);

    if (best === null) {
      best = { entry, score, matchType: isExact ? 'exact' : 'high' };
      continue;
    }

    const bestEntry = best.entry;
    const bestScore: number = best.score;
    const isBestExact: boolean = bestScore === 1.0;
    const bestOwnerBonus: number = bestEntry.ownerId === accountId ? 0.01 : 0;
    const bestAdjusted: number = bestScore + bestOwnerBonus + (bestEntry.pinned ? 0.005 : 0);

    if ((isExact && !isBestExact) || (isExact === isBestExact && adjusted > bestAdjusted)) {
      best = {
        entry,
        score,
        matchType: isExact ? 'exact' : 'high',
      };
    }
  }

  return best;
}

export function retrieveContextMemories(
  entries: MemoryEntry[],
  query: string,
  accountId: string,
  isFamilyMember: boolean,
  isHost: boolean,
  maxQa = 4,
  maxFacts = 6
): { facts: MemoryEntry[]; qa: MemorySearchResult[] } {
  const queryNorm = normalizeText(query);
  const queryTokens = tokenize(query);
  const queryGrams = buildCharTrigrams(queryNorm);
  const queryNumbers = extractNumbers(queryNorm);
  const queryNeg = hasNegation(queryNorm);

  const factCandidates: Array<{ entry: MemoryEntry; rank: number }> = [];
  const qaCandidates: MemorySearchResult[] = [];

  for (const entry of entries) {
    if (!canAccountAccessEntry(entry, accountId, isFamilyMember, isHost)) continue;
    if (!entry.answer?.trim()) continue;

    if (entry.kind === 'fact') {
      const sim = computeSimilarity(queryNorm, queryTokens, queryGrams, queryNumbers, queryNeg, entry);
      const ownerBoost = entry.ownerId === accountId ? 0.3 : 0;
      const pinBoost = entry.pinned ? 0.5 : 0;
      factCandidates.push({
        entry,
        rank: sim + ownerBoost + pinBoost + Math.min(entry.useCount, 10) * 0.01,
      });
      continue;
    }

    const score = computeSimilarity(queryNorm, queryTokens, queryGrams, queryNumbers, queryNeg, entry);
    if (score >= 0.24) {
      qaCandidates.push({
        entry,
        score,
        matchType: score >= 0.999 ? 'exact' : score >= 0.88 ? 'high' : 'context',
      });
    }
  }

  factCandidates.sort((a, b) => b.rank - a.rank || b.entry.updatedAt.localeCompare(a.entry.updatedAt));
  qaCandidates.sort(
    (a, b) =>
      b.score - a.score ||
      Number(Boolean(b.entry.pinned)) - Number(Boolean(a.entry.pinned)) ||
      b.entry.updatedAt.localeCompare(a.entry.updatedAt)
  );

  return {
    facts: factCandidates.slice(0, maxFacts).map((f) => f.entry),
    qa: qaCandidates.slice(0, maxQa),
  };
}

export function buildMemoryPromptSection(facts: MemoryEntry[], qa: MemorySearchResult[]): string {
  if (facts.length === 0 && qa.length === 0) return '';
  const lines: string[] = [];
  lines.push('Stored long-term memory from previous questions and answers (use naturally when relevant to reply faster and more accurately; do not mention raw database IDs):');

  if (facts.length > 0) {
    lines.push('Known user / household facts:');
    for (const f of facts) {
      lines.push(`- ${f.answer.slice(0, 220)}`);
    }
  }

  if (qa.length > 0) {
    lines.push('Relevant past Q&A knowledge:');
    for (const item of qa) {
      const qShort = item.entry.question.replace(/\s+/g, ' ').trim().slice(0, 140);
      const aShort = item.entry.answer.replace(/\s+/g, ' ').trim().slice(0, 320);
      lines.push(`- Q: ${qShort} -> A: ${aShort}`);
    }
  }

  return lines.join('\n');
}

export interface ExtractedFact {
  topic: string;
  statement: string;
}

const FACT_PATTERNS: Array<{ topic: string; re: RegExp; format: (m: RegExpMatchArray) => string }> = [
  {
    topic: 'Remembered note',
    re: /\b(?:please\s+)?(?:remember|note|keep in mind)(?:\s+that)?\s+(.{6,160})/i,
    format: (m) => m[1].trim().replace(/[.?!]+$/, ''),
  },
  {
    topic: 'Name preference',
    re: /\b(?:my name is|call me|i am called)\s+([\p{L}\s]{2,40})(?:[.!,]|$)/iu,
    format: (m) => `User's name / preferred name: ${m[1].trim()}`,
  },
  {
    topic: 'Location',
    re: /\b(?:i live in|i am from|i'm from|my hometown is|my city is)\s+([\p{L}\s,]{2,50})(?:[.!]|$)/iu,
    format: (m) => `User lives in / is from: ${m[1].trim()}`,
  },
  {
    topic: 'Work / Study',
    re: /\b(?:i work as|i am a|i'm a|i study)\s+([\p{L}\s0-9-]{3,55})(?:[.!,]|$)/iu,
    format: (m) => `User background: ${m[0].trim().replace(/[.!,]+$/, '')}`,
  },
  {
    topic: 'Preference',
    re: /\b(?:my favorite|my favourite)\s+([\p{L}\s]{2,25})\s+is\s+([\p{L}\s0-9-]{2,45})(?:[.!]|$)/iu,
    format: (m) => `Favorite ${m[1].trim()}: ${m[2].trim()}`,
  },
  {
    topic: 'Preference',
    re: /\b(?:i prefer|i really like|i love)\s+([\p{L}\s0-9-]{3,55})(?:[.!]|$)/iu,
    format: (m) => `User preference: ${m[0].trim().replace(/[.!]+$/, '')}`,
  },
  // Assamese native
  {
    topic: 'Name preference',
    re: /মোৰ নাম\s+([\u0980-\u09FF\p{L}\s]{2,35})/u,
    format: (m) => `User's name: ${m[1].trim()}`,
  },
  {
    topic: 'Location',
    re: /(?:মোৰ ঘৰ|মই)\s+([\u0980-\u09FF\p{L}\s]{2,35}?)(?:ত থাকোঁ|ত থাকো|ৰ পৰা|ত)/u,
    format: (m) => `User location: ${m[1].trim()}`,
  },
  {
    topic: 'Remembered note',
    re: /(?:মনে ৰাখিবা|মনে ৰাখা)\s+(.{5,140})/u,
    format: (m) => m[1].trim().replace(/[।.?!]+$/, ''),
  },
  // Roman Assamese
  {
    topic: 'Name preference',
    re: /\bmor naam\s+([a-zA-Z\s]{2,35})(?:[.!,]|$)/i,
    format: (m) => `User's name: ${m[1].trim()}`,
  },
  {
    topic: 'Location',
    re: /\bmor ghor\s+([a-zA-Z\s]{2,35})(?:[.!,]|$)/i,
    format: (m) => `User hometown: ${m[1].trim()}`,
  },
  {
    topic: 'Remembered note',
    re: /\bmone rakhiba\s+(.{5,140})/i,
    format: (m) => m[1].trim().replace(/[.?!]+$/, ''),
  },
  // Hindi native
  {
    topic: 'Name preference',
    re: /मेरा नाम\s+([\u0900-\u097F\p{L}\s]{2,35})(?:\s+है|[।.,]|$)/u,
    format: (m) => `User's name: ${m[1].trim()}`,
  },
  {
    topic: 'Location',
    re: /मैं\s+([\u0900-\u097F\p{L}\s]{2,35}?)\s+(?:में रहता|में रहती|से हूँ|से हूं)/u,
    format: (m) => `User location: ${m[1].trim()}`,
  },
  {
    topic: 'Remembered note',
    re: /याद रखना\s+(.{5,140})/u,
    format: (m) => m[1].trim().replace(/[।.?!]+$/, ''),
  },
  // Hinglish
  {
    topic: 'Name preference',
    re: /\bmera naam\s+([a-zA-Z\s]{2,35})(?:\s+hai|[.!,]|$)/i,
    format: (m) => `User's name: ${m[1].trim()}`,
  },
  {
    topic: 'Location',
    re: /\bmain\s+([a-zA-Z\s]{2,35})\s+(?:mein rehta|mein rehti|se hoon|se hun)\b/i,
    format: (m) => `User location: ${m[1].trim()}`,
  },
  {
    topic: 'Remembered note',
    re: /\byaad rakhna\s+(.{5,140})/i,
    format: (m) => m[1].trim().replace(/[.?!]+$/, ''),
  },
];

export function extractFactsFromUserMessage(rawMessage: string): ExtractedFact[] {
  const text = String(rawMessage || '').trim();
  if (text.length < 6 || text.length > 400) return [];
  if (RE_SECRET_CONTENT.test(text)) return [];
  // Skip pure questions like "remember what my name is?"
  if (/\?\s*$/.test(text) && !/\b(remember|note|মনে|याद|yaad)\b/i.test(text)) return [];
  if (/\bremember\s+(what|when|where|who|why|how|if|my\s+name\??)\b/i.test(text)) return [];

  const found: ExtractedFact[] = [];
  const seenStatements = new Set<string>();

  for (const rule of FACT_PATTERNS) {
    const match = text.match(rule.re);
    if (!match) continue;
    const statement = rule.format(match).replace(/\s+/g, ' ').trim();
    if (statement.length < 5 || statement.length > 180) continue;
    const key = normalizeText(statement);
    if (!key || seenStatements.has(key)) continue;
    seenStatements.add(key);
    found.push({ topic: rule.topic, statement });
    if (found.length >= 2) break;
  }

  return found;
}
