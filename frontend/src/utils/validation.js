const GARBAGE_WORDS = new Set([
  'test', 'testing', 'tester', 'asdf', 'asdfg', 'asdfgh', 'asd', 'qwe', 'qwert', 'qwerty',
  'zxc', 'zxcv', 'zxcvb', 'qazwsx', 'hjkl', 'uiop', 'dfgh', 'cvbn', 'fghj', 'tyui', 'ghjk',
  'vbnm', 'abcd', 'abcde', 'abc', 'xyz', 'garbage', 'gibberish', 'dummy', 'fake', 'none',
  'null', 'undefined', 'unknown', 'sample', 'temp', 'admin', 'user', 'patient', 'doctor',
  'name', 'foo', 'bar', 'baz', 'blah', 'random', 'idk', 'na', 'demo', 'anon', 'anonymous',
  'nobody', 'something', 'anything', 'nothing', 'invalid', 'aaa', 'bbb', 'ccc', 'xxx', 'yyy', 'zzz',
]);

const MEDICINE_GARBAGE_WORDS = new Set([
  ...GARBAGE_WORDS,
  'medicine', 'tablet', 'pill', 'drug', 'med', 'meds', 'capsule', 'syrup',
]);

const KEYBOARD_MASH_SUBSTRINGS = [
  'qwerty', 'qwert', 'qwrty', 'werty', 'ertyu', 'rtyui', 'rtyu', 'tyuio', 'yuiop',
  'asdfg', 'asdf', 'sdfgh', 'dfghj', 'fghjk', 'ghjkl',
  'zxcvb', 'zxcv', 'xcvbn', 'cvbnm',
  'poiu', 'oiuy', 'iuyt', 'uytr', 'ytre', 'trew', 'rewq',
  'lkjh', 'kjhg', 'jhgf', 'hgfd', 'gfds', 'fdsa',
  'mnbv', 'nbvc', 'bvcx', 'vcxz',
  'qazwsx', 'qazw', 'wsxe', 'hjkl', 'uiop', 'dfgh', 'cvbn', 'fghj', 'tyui', 'ghjk', 'vbnm', 'abcd',
];

const HONORIFICS = new Set(['dr', 'mr', 'mrs', 'ms', 'prof', 'jr', 'sr', 'st']);
const DOSAGE_QUANTITY_WORDS = /^(half|quarter|one|two|three|four|five|six|single|double)\b/i;

const VOWEL_RE = /[aeiouy\u00C0-\u024F]/i;
const CONSONANT_RUN_5_RE = /[bcdfghjklmnpqrstvwxz]{5,}/i;
const LEADING_CONSONANT_4_RE = /^[bcdfghjklmnpqrstvwxz]{4,}/i;
const TRAILING_CONSONANT_4_RE = /[bcdfghjklmnpqrstvwxz]{4,}$/i;

function normalizeSpaces(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

function hasKeyboardMash(lettersLower) {
  return KEYBOARD_MASH_SUBSTRINGS.some((seq) => lettersLower.includes(seq));
}

function countEffectiveVowels(word) {
  let count = 0;
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (/[aeiou\u00C0-\u024F]/i.test(ch)) {
      count++;
    } else if (ch.toLowerCase() === 'y') {
      // Treat 'y' as a vowel only when it isn't a leading consonant before a vowel (e.g. "yug...")
      const nextIsVowel = i + 1 < word.length && /[aeiou]/i.test(word[i + 1]);
      if (!(i === 0 && nextIsVowel)) count++;
    }
  }
  return count;
}

function hasGibberishConsonants(word) {
  return CONSONANT_RUN_5_RE.test(word) || TRAILING_CONSONANT_4_RE.test(word);
}

export function validatePersonName(value, label = 'Name') {
  const trimmed = normalizeSpaces(value);
  if (!trimmed) {
    return { valid: false, message: `${label} is required.` };
  }

  if (/^(dr|mr|mrs|ms|prof)\.?$/i.test(trimmed)) {
    return { valid: false, message: `Please enter a complete ${label.toLowerCase()}.` };
  }

  const core = trimmed.replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '').trim();
  if (core.length < 2 || trimmed.length > 80) {
    return { valid: false, message: `${label} must be between 2 and 80 characters.` };
  }

  if (!/^[\p{L}\s.'-]+$/u.test(trimmed)) {
    return { valid: false, message: `${label} can only contain letters, spaces, dots, hyphens, and apostrophes.` };
  }

  if (/^[.'-]|[-']$/.test(trimmed) || /[.'-]{2,}/.test(trimmed)) {
    return { valid: false, message: `Enter a valid ${label.toLowerCase()}.` };
  }

  const lettersOnly = core.replace(/[^\p{L}]/gu, '');
  if (lettersOnly.length < 2) {
    return { valid: false, message: `${label} must contain at least 2 letters.` };
  }

  if (/(\p{L})\1{2,}/iu.test(lettersOnly)) {
    return { valid: false, message: `Enter a real ${label.toLowerCase()} (avoid repeated characters).` };
  }

  const lettersLower = lettersOnly.toLowerCase();
  const uniqueLetters = new Set(lettersLower).size;
  if (lettersLower.length >= 6 && uniqueLetters <= 2) {
    return { valid: false, message: `Enter a real ${label.toLowerCase()}.` };
  }

  if (hasKeyboardMash(lettersLower)) {
    return { valid: false, message: `Enter a valid ${label.toLowerCase()}, not random characters.` };
  }

  const words = core.split(/[\s.'-]+/).filter(Boolean);
  if (words.length === 0) {
    return { valid: false, message: `Enter a valid ${label.toLowerCase()}.` };
  }

  const normalizedCore = words.join(' ').toLowerCase();
  if (GARBAGE_WORDS.has(normalizedCore)) {
    return { valid: false, message: `Enter a real ${label.toLowerCase()}.` };
  }

  for (const word of words) {
    const wLower = word.toLowerCase();
    if (GARBAGE_WORDS.has(wLower)) {
      return { valid: false, message: `Enter a real ${label.toLowerCase()}.` };
    }
    if (HONORIFICS.has(wLower)) continue;
    if (word.length >= 3 && !VOWEL_RE.test(word)) {
      return { valid: false, message: `Enter a valid ${label.toLowerCase()}.` };
    }
    if (hasGibberishConsonants(word)) {
      return { valid: false, message: `Enter a valid ${label.toLowerCase()}.` };
    }
  }

  return { valid: true, value: trimmed };
}

export function validateMedicineName(value) {
  const trimmed = normalizeSpaces(value);
  if (!trimmed) {
    return { valid: false, message: 'Medicine name is required.' };
  }

  if (trimmed.length < 2 || trimmed.length > 80) {
    return { valid: false, message: 'Medicine name must be between 2 and 80 characters.' };
  }

  if (!/^[a-zA-Z0-9\s.'\-+/()]+$/.test(trimmed)) {
    return { valid: false, message: 'Medicine name contains invalid characters.' };
  }

  if (/^[^a-zA-Z0-9]|[.'\-+/(]$/.test(trimmed) || /[.'\-+/]{2,}/.test(trimmed)) {
    return { valid: false, message: 'Enter a valid medicine name.' };
  }

  const lettersOnly = trimmed.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length < 2) {
    return { valid: false, message: 'Medicine name must include at least 2 letters (e.g. Paracetamol, Dolo 650).' };
  }

  if (/([a-zA-Z])\1{2,}/i.test(lettersOnly)) {
    return { valid: false, message: 'Enter a real medicine name (avoid repeated characters).' };
  }

  const lettersLower = lettersOnly.toLowerCase();
  if (lettersLower.length >= 6 && new Set(lettersLower).size <= 2) {
    return { valid: false, message: 'Enter a real medicine name.' };
  }

  if (hasKeyboardMash(lettersLower)) {
    return { valid: false, message: 'Enter a valid medicine name, not random characters.' };
  }

  const alphaTokens = trimmed.match(/[a-zA-Z]+/g) || [];
  const joinedAlpha = alphaTokens.join(' ').toLowerCase();
  if (MEDICINE_GARBAGE_WORDS.has(joinedAlpha)) {
    return { valid: false, message: 'Enter a real medicine name.' };
  }

  for (const token of alphaTokens) {
    const tLower = token.toLowerCase();
    if (MEDICINE_GARBAGE_WORDS.has(tLower)) {
      return { valid: false, message: 'Enter a real medicine name.' };
    }
    const isShortAcronym = token === token.toUpperCase() && token.length <= 4;
    if (!isShortAcronym && token.length >= 3 && !VOWEL_RE.test(token)) {
      return { valid: false, message: 'Enter a valid medicine name.' };
    }
    if (hasGibberishConsonants(token) || LEADING_CONSONANT_4_RE.test(token)) {
      return { valid: false, message: 'Enter a valid medicine name, not random characters.' };
    }
    if (!isShortAcronym && token.length >= 5 && countEffectiveVowels(token) / token.length < 0.2) {
      return { valid: false, message: 'Enter a valid medicine name, not random characters.' };
    }
  }

  return { valid: true, value: trimmed };
}

export function validateDosage(value) {
  const trimmed = normalizeSpaces(value);
  if (!trimmed) {
    return { valid: true, value: '' };
  }

  if (trimmed.length > 50) {
    return { valid: false, message: 'Dosage must be 50 characters or fewer.' };
  }

  if (!/^[a-zA-Z0-9\s.,/+\-%()]+$/.test(trimmed)) {
    return { valid: false, message: 'Dosage contains invalid characters (e.g. 500mg, 1 tablet, 5 ml).' };
  }

  if (!/\d/.test(trimmed) && !DOSAGE_QUANTITY_WORDS.test(trimmed)) {
    return { valid: false, message: 'Enter a valid dosage with a quantity or strength (e.g. 500mg, 1 tablet, 5 ml).' };
  }

  const alphaTokens = trimmed.match(/[a-zA-Z]+/g) || [];
  for (const token of alphaTokens) {
    const tLower = token.toLowerCase();
    if (GARBAGE_WORDS.has(tLower) || hasKeyboardMash(tLower)) {
      return { valid: false, message: 'Enter a valid dosage (e.g. 500mg, 1 tablet, 5 ml).' };
    }
    if (hasGibberishConsonants(token)) {
      return { valid: false, message: 'Enter a valid dosage (e.g. 500mg, 1 tablet, 5 ml).' };
    }
    if (token.length >= 5 && countEffectiveVowels(token) / token.length < 0.2) {
      return { valid: false, message: 'Enter a valid dosage (e.g. 500mg, 1 tablet, 5 ml).' };
    }
    if (/([a-zA-Z])\1{2,}/i.test(token)) {
      return { valid: false, message: 'Enter a valid dosage (e.g. 500mg, 1 tablet, 5 ml).' };
    }
  }

  return { valid: true, value: trimmed };
}

export function validateMedicineNotes(value) {
  const trimmed = normalizeSpaces(value);
  if (!trimmed) {
    return { valid: true, value: '' };
  }

  const alphaTokens = trimmed.match(/[a-zA-Z]+/g) || [];
  for (const token of alphaTokens) {
    const tLower = token.toLowerCase();
    if (hasKeyboardMash(tLower) || hasGibberishConsonants(token) || /([a-zA-Z])\1{3,}/i.test(token)) {
      return { valid: false, message: 'Please enter meaningful medicine notes or leave it blank.' };
    }
  }

  return { valid: true, value: trimmed };
}

const REASON_TOKEN_GARBAGE = new Set([
  'asdf', 'asdfg', 'asdfgh', 'asd', 'qwe', 'qwert', 'qwerty', 'zxc', 'zxcv', 'zxcvb',
  'qazwsx', 'hjkl', 'uiop', 'dfgh', 'cvbn', 'fghj', 'tyui', 'ghjk', 'vbnm',
  'abcd', 'abcde', 'garbage', 'gibberish', 'dummy', 'fake', 'blah', 'idk',
  'aaa', 'bbb', 'ccc', 'xxx', 'yyy', 'zzz',
]);

export function validateAppointmentReason(value) {
  const trimmed = normalizeSpaces(value);
  if (!trimmed || trimmed.length < 5) {
    return { valid: false, message: 'Reason must be at least 5 characters.' };
  }
  if (trimmed.length > 500) {
    return { valid: false, message: 'Reason must be 500 characters or fewer.' };
  }

  const lettersOnly = trimmed.replace(/[^\p{L}]/gu, '');
  if (lettersOnly.length < 3) {
    return { valid: false, message: 'Please enter a valid reason for your visit (e.g. Fever, Routine checkup).' };
  }

  if (/(.)\1{3,}/.test(trimmed)) {
    return { valid: false, message: 'Please enter a valid reason for your visit, not repeated characters.' };
  }

  const lettersLower = lettersOnly.toLowerCase();
  if (lettersLower.length >= 6 && new Set(lettersLower).size <= 2) {
    return { valid: false, message: 'Please enter a real reason for your visit.' };
  }

  const alphaTokens = trimmed.match(/[a-zA-Z]+/g) || [];
  const joinedAlpha = alphaTokens.join(' ').toLowerCase();
  if (GARBAGE_WORDS.has(joinedAlpha)) {
    return { valid: false, message: 'Please enter a real reason for your visit.' };
  }

  for (const token of alphaTokens) {
    const tLower = token.toLowerCase();
    if (hasKeyboardMash(tLower) || REASON_TOKEN_GARBAGE.has(tLower)) {
      return { valid: false, message: 'Please enter a meaningful reason, not random characters.' };
    }
    const isShortAcronym = token === token.toUpperCase() && token.length <= 4;
    if (isShortAcronym) continue;
    if (token.length >= 3 && !VOWEL_RE.test(token)) {
      return { valid: false, message: 'Please enter a meaningful reason, not random characters.' };
    }
    if (hasGibberishConsonants(token) || LEADING_CONSONANT_4_RE.test(token)) {
      return { valid: false, message: 'Please enter a meaningful reason, not random characters.' };
    }
    if (token.length >= 5 && countEffectiveVowels(token) / token.length < 0.2) {
      return { valid: false, message: 'Please enter a meaningful reason, not random characters.' };
    }
    if (/([a-zA-Z])\1{2,}/i.test(token)) {
      return { valid: false, message: 'Please enter a meaningful reason, not repeated characters.' };
    }
  }

  return { valid: true, value: trimmed };
}

function parseSingleTimePart(rawPart, fallbackMeridiem = null) {
  const cleaned = normalizeSpaces(rawPart)
    .replace(/(^|[\s\d:.])([ap])\.?\s*m\.?(?=$|[\s,/\-–—])/gi, (_, prefix, ap) => `${prefix}${ap.toUpperCase()}M`);

  const match = cleaned.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  const hour = Number(match[1]);
  const hasMinutes = match[2] !== undefined;
  const minute = hasMinutes ? Number(match[2]) : 0;
  let meridiem = match[3] ? match[3].toUpperCase() : null;

  if (!meridiem && !hasMinutes) {
    if (!fallbackMeridiem) return null;
    meridiem = fallbackMeridiem;
  }

  if (minute < 0 || minute > 59) return null;

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    const minStr = String(minute).padStart(2, '0');
    return { formatted: `${hour}:${minStr} ${meridiem}`, meridiem };
  }

  if (hour < 0 || hour > 23) return null;
  const hourStr = String(hour).padStart(2, '0');
  const minStr = String(minute).padStart(2, '0');
  return { formatted: `${hourStr}:${minStr}`, meridiem: null };
}

export function validateTimeSlot(value, { required = false } = {}) {
  const trimmed = normalizeSpaces(value);
  if (!trimmed) {
    if (required) {
      return {
        valid: false,
        message: 'Enter a valid time slot (e.g. 8:00 AM, 14:30, or 10:00 AM - 10:30 AM).',
      };
    }
    return { valid: true, value: '' };
  }

  const rangeMatch = trimmed.match(/^(.+?)\s*(?:[-–—]|\bto\b)\s*(.+)$/i);
  if (rangeMatch) {
    const endParsed = parseSingleTimePart(rangeMatch[2]);
    if (!endParsed) {
      return {
        valid: false,
        message: 'Enter a valid time slot (e.g. 8:00 AM, 14:30, or 10:00 AM - 10:30 AM).',
      };
    }
    const startParsed = parseSingleTimePart(rangeMatch[1], endParsed.meridiem);
    if (!startParsed) {
      return {
        valid: false,
        message: 'Enter a valid time slot (e.g. 8:00 AM, 14:30, or 10:00 AM - 10:30 AM).',
      };
    }
    return { valid: true, value: `${startParsed.formatted} - ${endParsed.formatted}` };
  }

  const listParts = trimmed.split(/\s*[,/]\s*/);
  if (listParts.length > 1) {
    const formattedParts = [];
    for (const part of listParts) {
      if (!part) {
        return {
          valid: false,
          message: 'Enter a valid time (e.g. 8:00 AM, 14:30, or 8:00 AM, 8:00 PM).',
        };
      }
      const parsed = parseSingleTimePart(part);
      if (!parsed) {
        return {
          valid: false,
          message: 'Enter a valid time (e.g. 8:00 AM, 14:30, or 8:00 AM, 8:00 PM).',
        };
      }
      formattedParts.push(parsed.formatted);
    }
    return { valid: true, value: formattedParts.join(', ') };
  }

  const single = parseSingleTimePart(trimmed);
  if (!single) {
    return {
      valid: false,
      message: 'Enter a valid time (e.g. 8:00 AM, 14:30, or 10:00 AM - 10:30 AM).',
    };
  }

  return { valid: true, value: single.formatted };
}

export function format24hTo12h(time24) {
  if (!time24 || !/^\d{2}:\d{2}$/.test(time24)) return '';
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${mStr} ${suffix}`;
}
