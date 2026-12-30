export type ReplyScriptMode = 'match' | 'native' | 'roman' | 'english';

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  romanLabel?: string;
  scriptHint?: string;
  dir?: 'ltr' | 'rtl';
  speechCode: string;
  ttsCode: string;
}

export const FOCUS_LANGUAGE_CODES = ['auto', 'as-IN', 'hi-IN', 'en-IN', 'tri'] as const;

export type VoiceGender = 'female' | 'male';
export type VoiceAccent = 'auto' | 'as-IN' | 'hi-IN' | 'en-IN';

export const GEMINI_VOICES: Array<{ id: string; label: string; gender: VoiceGender; tone: string }> = [
  { id: 'Kore', label: 'Kore', gender: 'female', tone: 'Warm & natural (Female)' },
  { id: 'Zephyr', label: 'Zephyr', gender: 'female', tone: 'Bright & friendly (Female)' },
  { id: 'Fenrir', label: 'Fenrir', gender: 'male', tone: 'Calm & steady (Male)' },
  { id: 'Puck', label: 'Puck', gender: 'male', tone: 'Light & friendly (Male)' },
];

export const DEFAULT_VOICE_BY_GENDER: Record<VoiceGender, string> = {
  female: 'Kore',
  male: 'Fenrir',
};

export const VOICE_ACCENTS: Array<{ id: VoiceAccent; label: string; shortLabel: string; sampleText: string }> = [
  {
    id: 'auto',
    label: 'Auto (match reply: AS / HI / EN)',
    shortLabel: 'Auto',
    sampleText: 'নমস্কাৰ! नमस्ते! Hello, I am Bitu, your voice assistant.',
  },
  {
    id: 'as-IN',
    label: 'Assamese accent (অসমীয়া)',
    shortLabel: 'Assamese accent',
    sampleText: 'নমস্কাৰ! মই বিটু। আপুনি কেনে আছে? আজি মই আপোনাক কেনেকৈ সহায় কৰিব পাৰোঁ?',
  },
  {
    id: 'hi-IN',
    label: 'Hindi accent (हिन्दी)',
    shortLabel: 'Hindi accent',
    sampleText: 'नमस्ते! मैं बिटू हूँ। आज मैं आपकी क्या मदद कर सकता हूँ?',
  },
  {
    id: 'en-IN',
    label: 'English accent (India)',
    shortLabel: 'English accent',
    sampleText: 'Hello! I am Bitu. How can I help you today?',
  },
];

export const REPLY_SCRIPT_OPTIONS: Array<{ id: ReplyScriptMode; label: string; description: string }> = [
  { id: 'match', label: 'Match my typing', description: 'Reply in the same language and script you use (e.g. Roman Assamese → Roman Assamese, Hinglish → Hinglish)' },
  { id: 'native', label: 'Native script', description: 'Reply in original script (অসমীয়া, हिन्दी, ਪੰਜਾਬੀ, etc.)' },
  { id: 'roman', label: 'English letters', description: 'Reply in Indian language written in English letters (Axomiya, Hinglish, etc.)' },
  { id: 'english', label: 'English', description: 'Understand Assamese, Hindi, or any Indian language, and reply in clear English' },
];

export const INDIAN_LANGUAGES: LanguageOption[] = [
  {
    code: 'auto',
    name: 'Auto-detect',
    nativeName: 'All Indian Languages',
    romanLabel: 'Hinglish · Axomiya · Punjabi · English',
    speechCode: 'en-IN',
    ttsCode: 'en-IN',
  },
  {
    code: 'tri',
    name: 'All 3 (AS + HI + EN)',
    nativeName: 'অসমীয়া · हिन्दी · English',
    romanLabel: 'Speak & reply in all three languages',
    speechCode: 'en-IN',
    ttsCode: 'as-IN',
  },
  {
    code: 'en-IN',
    name: 'English (India)',
    nativeName: 'English',
    romanLabel: 'Indian English & code-mix',
    speechCode: 'en-IN',
    ttsCode: 'en-IN',
  },
  {
    code: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    romanLabel: 'Hinglish',
    scriptHint: 'Devanagari',
    speechCode: 'hi-IN',
    ttsCode: 'hi-IN',
  },
  {
    code: 'as-IN',
    name: 'Assamese',
    nativeName: 'অসমীয়া',
    romanLabel: 'Axomiya (Roman)',
    scriptHint: 'Bengali-Assamese',
    speechCode: 'as-IN',
    ttsCode: 'as-IN',
  },
  {
    code: 'pa-IN',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    romanLabel: 'Roman Punjabi',
    scriptHint: 'Gurmukhi',
    speechCode: 'pa-IN',
    ttsCode: 'pa-IN',
  },
  {
    code: 'bn-IN',
    name: 'Bengali',
    nativeName: 'বাংলা',
    romanLabel: 'Banglish',
    scriptHint: 'Bengali',
    speechCode: 'bn-IN',
    ttsCode: 'bn-IN',
  },
  {
    code: 'mr-IN',
    name: 'Marathi',
    nativeName: 'मराठी',
    romanLabel: 'Roman Marathi',
    scriptHint: 'Devanagari',
    speechCode: 'mr-IN',
    ttsCode: 'mr-IN',
  },
  {
    code: 'gu-IN',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    romanLabel: 'Roman Gujarati',
    scriptHint: 'Gujarati',
    speechCode: 'gu-IN',
    ttsCode: 'gu-IN',
  },
  {
    code: 'ta-IN',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    romanLabel: 'Tanglish',
    scriptHint: 'Tamil',
    speechCode: 'ta-IN',
    ttsCode: 'ta-IN',
  },
  {
    code: 'te-IN',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    romanLabel: 'Tenglish',
    scriptHint: 'Telugu',
    speechCode: 'te-IN',
    ttsCode: 'te-IN',
  },
  {
    code: 'kn-IN',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    romanLabel: 'Kanglish',
    scriptHint: 'Kannada',
    speechCode: 'kn-IN',
    ttsCode: 'kn-IN',
  },
  {
    code: 'ml-IN',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    romanLabel: 'Manglish',
    scriptHint: 'Malayalam',
    speechCode: 'ml-IN',
    ttsCode: 'ml-IN',
  },
  {
    code: 'or-IN',
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    romanLabel: 'Roman Odia',
    scriptHint: 'Odia',
    speechCode: 'or-IN',
    ttsCode: 'or-IN',
  },
  {
    code: 'ur-IN',
    name: 'Urdu',
    nativeName: 'اردو',
    romanLabel: 'Roman Urdu',
    scriptHint: 'Nastaliq',
    dir: 'rtl',
    speechCode: 'ur-IN',
    ttsCode: 'ur-IN',
  },
  {
    code: 'ne-IN',
    name: 'Nepali',
    nativeName: 'नेपाली',
    romanLabel: 'Roman Nepali',
    scriptHint: 'Devanagari',
    speechCode: 'ne-NP',
    ttsCode: 'ne-IN',
  },
  {
    code: 'sa-IN',
    name: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    romanLabel: 'IAST / Roman',
    scriptHint: 'Devanagari',
    speechCode: 'hi-IN',
    ttsCode: 'hi-IN',
  },
  {
    code: 'kok-IN',
    name: 'Konkani',
    nativeName: 'कोंकणी',
    romanLabel: 'Roman Konkani',
    scriptHint: 'Devanagari',
    speechCode: 'kok-IN',
    ttsCode: 'mr-IN',
  },
  {
    code: 'mai-IN',
    name: 'Maithili',
    nativeName: 'मैथिली',
    romanLabel: 'Roman Maithili',
    scriptHint: 'Devanagari',
    speechCode: 'hi-IN',
    ttsCode: 'hi-IN',
  },
  {
    code: 'doi-IN',
    name: 'Dogri',
    nativeName: 'डोगरी',
    romanLabel: 'Roman Dogri',
    scriptHint: 'Devanagari',
    speechCode: 'hi-IN',
    ttsCode: 'hi-IN',
  },
  {
    code: 'mni-IN',
    name: 'Manipuri (Meitei)',
    nativeName: 'মৈতৈলোন্',
    romanLabel: 'Roman Meitei',
    scriptHint: 'Bengali / Meetei Mayek',
    speechCode: 'bn-IN',
    ttsCode: 'bn-IN',
  },
  {
    code: 'brx-IN',
    name: 'Bodo',
    nativeName: 'बड़ो',
    romanLabel: 'Roman Bodo',
    scriptHint: 'Devanagari',
    speechCode: 'hi-IN',
    ttsCode: 'hi-IN',
  },
  {
    code: 'sat-IN',
    name: 'Santali',
    nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ',
    romanLabel: 'Roman Santali',
    scriptHint: 'Ol Chiki',
    speechCode: 'hi-IN',
    ttsCode: 'hi-IN',
  },
  {
    code: 'ks-IN',
    name: 'Kashmiri',
    nativeName: 'کٲشُر',
    romanLabel: 'Roman Kashmiri',
    scriptHint: 'Perso-Arabic',
    dir: 'rtl',
    speechCode: 'ur-IN',
    ttsCode: 'ur-IN',
  },
  {
    code: 'sd-IN',
    name: 'Sindhi',
    nativeName: 'سنڌي',
    romanLabel: 'Roman Sindhi',
    scriptHint: 'Perso-Arabic',
    dir: 'rtl',
    speechCode: 'sd-IN',
    ttsCode: 'ur-IN',
  },
];

export function getLanguageByCode(code?: string): LanguageOption {
  return INDIAN_LANGUAGES.find((l) => l.code === code) || INDIAN_LANGUAGES[0];
}

// Pre-compiled regexes & Sets for instant O(n) text cleaning and language detection
const RE_CODE_BLOCK = /```[\s\S]*?```/g;
const RE_IMAGE_MD = /!\[[^\]]*\]\([^)]*\)/g;
const RE_LINK_MD = /\[([^\]]+)\]\((?:https?:\/\/|\/)[^)]*\)/g;
const RE_URL = /https?:\/\/\S+/g;
const RE_MD_SYMBOLS = /[#*_`>~|]/g;
const RE_LIST_PREFIX = /^\s*[-+•]\s+/gm;
const RE_MULTI_SPACE = /\s+/g;
const RE_RTL_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const RE_AS_ONLY_LETTERS = /[\u09F0\u09F1]/;
const RE_SPLIT_NATIVE = /[\s,.;:!?()[\]{}"“”।]+/;
const RE_NON_ROMAN_CHARS = /[^a-z\s]/g;
const RE_AS_ROMAN_STRONG =
  /\b(korisa|koribo|kenekua|nomoskar|dhonyobad|ghorote|ghoroloi|bhal asu|moi bhal|tumar naam)\b/i;
const RE_PA_ROMAN_PHRASE = /\b(sat sri akal|ki haal|ki karde)\b/i;
const RE_HI_ROMAN_PHRASE = /\b(kar rahe)\b/i;

const AS_NATIVE_WORD_SET = new Set([
  'মই', 'তুমি', 'আপুনি', 'আপোনাৰ', 'তোমাৰ', 'মোৰ', 'আছে', 'আছো', 'আছোঁ',
  'নমস্কাৰ', 'কেনে', 'কেনেকৈ', 'ভাল', 'কি', 'কৰিছা', 'কৰিব', 'কৰিম',
  'পাৰো', 'পাৰোঁ', 'পাৰা', 'আজি', 'আজিৰ', 'কোৱা', 'কোৱাচোন', 'দিয়া', 'দিয়া',
  'কথা', 'ঘৰ', 'খবৰ', 'অসমীয়া', 'অসমীয়া', 'হয়', 'হয়', 'নহয়', 'নহয়', 'আৰু',
  'হৈছে', 'লাগিছে', 'বিটু',
]);
const BN_NATIVE_WORD_SET = new Set([
  'আমি', 'তুই', 'আপনার', 'তোমার', 'আছি', 'কেমন', 'ভালো', 'নমস্কার', 'করছ', 'করব',
  'পারি', 'বলো', 'হয়েছে', 'বাংলা',
]);
const AS_ROMAN_WORD_SET = new Set([
  'moi', 'tumi', 'apuni', 'tumar', 'tumak', 'mor', 'apunar',
  'kenekua', 'kene', 'asa', 'ase', 'asu', 'aso', 'bhal',
  'aaji', 'aji', 'khobor', 'dhonyobad', 'nomoskar', 'kowa',
  'kotha', 'ghor', 'ghorote', 'ghoroloi', 'aro', 'aru', 'jaam',
  'hoise', 'korisa', 'korise', 'koribo', 'korim', 'parim', 'para',
  'paro', 'lagise', 'hobo', 'ketiya', 'kio', 'eta', 'kiba',
  'bonam', 'khana', 'bujai', 'bujisu', 'neki', 'nki', 'choun',
  'baideo', 'deuta', 'koka', 'aita', 'bhaiti', 'bhonti', 'axomiya',
]);
const HI_ROMAN_WORD_SET = new Set([
  'kaise', 'kaisa', 'mujhe', 'batao', 'kya', 'haal', 'hai',
  'nahi', 'mera', 'meri', 'aap', 'tum', 'tumhara', 'shukriya',
  'dhanyawad', 'aaj', 'hain', 'karo', 'mein',
  'samjhao', 'btao', 'accha', 'theek',
]);
const PA_ROMAN_WORD_SET = new Set([
  'tusi', 'kiven', 'menu', 'dasso', 'vadiya',
  'tuhada', 'kiddan', 'changa',
]);

export function detectTextDirection(text: string): 'ltr' | 'rtl' {
  return RE_RTL_SCRIPT.test(text) ? 'rtl' : 'ltr';
}

export function cleanTextForSpeech(text: string): string {
  return String(text || '')
    .replace(RE_CODE_BLOCK, ' ')
    .replace(RE_IMAGE_MD, ' ')
    .replace(RE_LINK_MD, '$1')
    .replace(RE_URL, ' ')
    .replace(RE_MD_SYMBOLS, ' ')
    .replace(RE_LIST_PREFIX, '')
    .replace(RE_MULTI_SPACE, ' ')
    .trim();
}

export function detectTtsLanguageCode(text: string, fallback = 'en-IN'): string {
  if (!text) return fallback;

  // Single-pass script character histogram
  let bnAs = 0;
  let deva = 0;
  let guru = 0;
  let gujr = 0;
  let orya = 0;
  let taml = 0;
  let telu = 0;
  let knda = 0;
  let mlym = 0;
  let arab = 0;

  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x0600 || code > 0x0D7F) continue;
    if (code >= 0x0980 && code <= 0x09FF) bnAs += 1;
    else if (code >= 0x0900 && code <= 0x097F) deva += 1;
    else if (code >= 0x0A00 && code <= 0x0A7F) guru += 1;
    else if (code >= 0x0A80 && code <= 0x0AFF) gujr += 1;
    else if (code >= 0x0B00 && code <= 0x0B7F) orya += 1;
    else if (code >= 0x0B80 && code <= 0x0BFF) taml += 1;
    else if (code >= 0x0C00 && code <= 0x0C7F) telu += 1;
    else if (code >= 0x0C80 && code <= 0x0CFF) knda += 1;
    else if (code >= 0x0D00 && code <= 0x0D7F) mlym += 1;
    else if (code >= 0x0600 && code <= 0x06FF) arab += 1;
  }

  let bestLang = '';
  let bestCount = 0;
  const check = (lang: string, count: number) => {
    if (count > bestCount) {
      bestCount = count;
      bestLang = lang;
    }
  };
  check('bn-as', bnAs);
  check('hi-IN', deva);
  check('pa-IN', guru);
  check('gu-IN', gujr);
  check('or-IN', orya);
  check('ta-IN', taml);
  check('te-IN', telu);
  check('kn-IN', knda);
  check('ml-IN', mlym);
  check('ur-IN', arab);

  if (bestCount > 0) {
    if (bestLang !== 'bn-as') return bestLang;
    if (RE_AS_ONLY_LETTERS.test(text)) return 'as-IN';
    let asNativeScore = 0;
    let bnNativeScore = 0;
    const tokens = text.split(RE_SPLIT_NATIVE);
    for (const tok of tokens) {
      if (!tok) continue;
      if (AS_NATIVE_WORD_SET.has(tok)) asNativeScore += 1;
      else if (BN_NATIVE_WORD_SET.has(tok)) bnNativeScore += 1;
    }
    return asNativeScore >= bnNativeScore && asNativeScore > 0 ? 'as-IN' : 'bn-IN';
  }

  // Romanized / code-mixed keyword hints (single-pass Set lookup)
  let asScore = 0;
  let hiScore = RE_HI_ROMAN_PHRASE.test(text) ? 1 : 0;
  let paScore = RE_PA_ROMAN_PHRASE.test(text) ? 2 : 0;
  const words = text.toLowerCase().replace(RE_NON_ROMAN_CHARS, ' ').split(/\s+/);
  for (const w of words) {
    if (!w) continue;
    if (AS_ROMAN_WORD_SET.has(w)) asScore += 1;
    if (HI_ROMAN_WORD_SET.has(w)) hiScore += 1;
    if (PA_ROMAN_WORD_SET.has(w)) paScore += 1;
  }

  if (asScore >= 1 && (asScore >= 2 || RE_AS_ROMAN_STRONG.test(text)) && asScore >= hiScore && asScore >= paScore) {
    return 'as-IN';
  }
  if (paScore >= 2 && paScore > hiScore && paScore > asScore) return 'pa-IN';
  if (hiScore >= 2 && hiScore > asScore && hiScore > paScore) return 'hi-IN';

  return fallback;
}

export const MULTILINGUAL_STARTERS = [
  {
    title: 'Roman Assamese (Axomiya)',
    prompt: 'Aaji ghorote bhal khana bonam. Easy aro tasty Assamese recipe eta kowa sun.',
  },
  {
    title: 'অসমীয়া (Assamese script)',
    prompt: 'নমস্কাৰ! আজিৰ দিনটো কেনেকৈ ভালকৈ কটাব পাৰি, ৫টা সহজ উপায় কোৱাচোন।',
  },
  {
    title: 'Hinglish (Hindi in English)',
    prompt: 'Mujhe batao aaj ke din ko productive kaise banayein? Short points mein samjhana.',
  },
  {
    title: 'English · Hindi · Assamese',
    prompt: 'Explain in Assamese, Hindi, and English how to connect my phone to this PC over Wi-Fi.',
  },
];
