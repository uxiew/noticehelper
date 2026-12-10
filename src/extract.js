// NoticeHelper extraction engine.
// Rule-based and deterministic: the same letter text always produces the
// same summary. No AI calls, no network — everything runs in the browser.

const MONTHS =
  'January|February|March|April|May|June|July|August|September|October|November|December|' +
  'Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';

const DATE_PATTERNS = [
  // 15 January 2027 / 15 Jan 2027
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\s+\\d{4}\\b`, 'gi'),
  // January 15, 2027 / Jan 15 2027
  new RegExp(`\\b(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}\\b`, 'gi'),
  // 15/01/2027, 15-01-2027, 15.01.2027
  /\b\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4}\b/g,
  // 2027-01-15
  /\b\d{4}-\d{2}-\d{2}\b/g
];

const MONEY_PATTERN =
  /(?:S\$|US\$|SGD|USD|RM|£|\$|€)\s?\d[\d,]*(?:\.\d{2})?|\b\d[\d,]*(?:\.\d{2})?\s?(?:dollars|SGD|USD)\b/gi;

// Phone numbers: international (+65 8123 4567), grouped (1800 555 1234),
// hyphenated (555-123-4567), or bracketed ((65) 6123 4567).
const PHONE_PATTERN =
  /(?:\+\d{1,3}[\s-]?)?(?:\(\d{2,4}\)[\s-]?)?\d{3,4}[\s-]\d{3,4}(?:[\s-]\d{3,4})?\b/g;

const REF_PATTERNS = [
  /(?:reference|ref\.?|account|acct\.?|bill|invoice|customer|case|policy|member(?:ship)?|registration|file)\s*(?:no\.?|number|id|#)?\s*(?:is)?\s*[:#]?\s*([A-Z]{1,4}[- ]?\d[\dA-Z-]{3,}|\d{5,})/gi
];

const ACTION_VERBS = [
  'pay', 'call', 'return', 'attend', 'bring', 'submit', 'contact', 'reply',
  'visit', 'book', 'confirm', 'complete', 'fill', 'sign', 'send', 'register',
  'renew', 'apply', 'arrive', 'present', 'show', 'keep', 'make', 'ensure',
  'note', 'remember', 'fast', 'collect', 'report', 'update', 'eat', 'drink'
];

const DEADLINE_CUES = [
  'by', 'before', 'no later than', 'due', 'deadline', 'on or before',
  'payable by', 'must be received by', 'expires'
];

const LETTER_TYPES = [
  {
    type: 'A bill you need to pay',
    typeZh: '一张要付款的账单',
    keys: ['bill', 'invoice', 'amount due', 'outstanding balance', 'payment due', 'utility', 'electricity', 'water bill', 'gas bill', 'phone bill']
  },
  {
    type: 'A hospital or clinic appointment letter',
    typeZh: '一封医院或诊所的预约信',
    keys: ['appointment', 'hospital', 'clinic', 'doctor', 'consultation', 'outpatient', 'medical']
  },
  {
    type: 'A government notice',
    typeZh: '一封政府通知',
    keys: ['government', 'ministry', 'department of', 'municipal', 'council', 'tax', 'revenue', 'immigration', 'social security']
  },
  {
    type: 'A bank or insurance letter',
    typeZh: '一封银行或保险的信',
    keys: ['bank', 'insurance', 'policy', 'premium', 'loan', 'mortgage', 'credit card']
  },
  {
    type: 'A letter from your housing provider',
    typeZh: '一封住房方面的信',
    keys: ['rent', 'landlord', 'housing', 'tenancy', 'lease', 'estate']
  }
];

function findAll(text, pattern) {
  const out = [];
  const re = new RegExp(pattern.source, pattern.flags);
  let m;
  while ((m = re.exec(text)) !== null) {
    const val = (m[1] ?? m[0]).trim();
    if (val && !out.some((v) => v.toLowerCase() === val.toLowerCase())) out.push(val);
    if (m.index === re.lastIndex) re.lastIndex++;
  }
  return out;
}

function splitSentences(text) {
  // Work line-by-line first: letter headers and label lines have no
  // sentence punctuation, and collapsing all newlines would glue them
  // into one unreadable blob. But letters also wrap sentences across
  // lines, so re-join a line onto the previous one when the previous
  // line doesn't end a sentence and this line starts lower-case/digit.
  const logicalLines = [];
  for (const rawLine of text.split(/\n+/)) {
    const line = rawLine.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const prev = logicalLines[logicalLines.length - 1];
    if (prev && !/[.!?:;]$/.test(prev) && /^[a-z0-9]/.test(line)) {
      logicalLines[logicalLines.length - 1] = `${prev} ${line}`;
    } else {
      logicalLines.push(line);
    }
  }
  const segments = [];
  for (const line of logicalLines) {
    for (const s of line.split(/(?<=[.!?])\s+/)) {
      const t = s.trim();
      if (t.length > 2) segments.push(t);
    }
  }
  return segments;
}

function classifyLetter(text, lang = 'en') {
  const lower = text.toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const entry of LETTER_TYPES) {
    const score = entry.keys.reduce((n, k) => n + (lower.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  if (best) return lang === 'zh' ? best.typeZh : best.type;
  // Fall back to the first non-empty line as the sender/subject.
  const firstLine = text.split('\n').map((l) => l.trim()).find((l) => l.length > 3);
  if (lang === 'zh') {
    return firstLine
      ? `一封信，开头写着：“${firstLine.slice(0, 80)}”`
      : '一封官方信件';
  }
  return firstLine
    ? `A letter that starts with: “${firstLine.slice(0, 80)}”`
    : 'An official letter';
}

function findDeadline(text, dates) {
  if (!dates.length) return null;
  const sentences = splitSentences(text);
  for (const s of sentences) {
    const lower = s.toLowerCase();
    if (DEADLINE_CUES.some((c) => lower.includes(c))) {
      for (const d of dates) {
        if (s.includes(d)) return d;
      }
    }
  }
  // No explicit cue: if the letter mentions "appointment", the date is likely
  // the appointment date; otherwise use the last date in the letter
  // (letters usually state the deadline last).
  return dates[dates.length - 1];
}

function findActions(text) {
  const sentences = splitSentences(text);
  const actions = [];
  const verbRe = new RegExp(`\\b(${ACTION_VERBS.join('|')})\\b`, 'i');
  for (const s of sentences) {
    const lower = s.toLowerCase();
    const hasVerb = verbRe.test(lower);
    const hasModal =
      /\b(please|must|need to|required to|remember to|do not forget|do not|don't|kindly)\b/.test(lower) ||
      /^\s*(pay|call|return|attend|bring|submit|contact|reply|visit|book|confirm|complete|fill|sign|send|register|renew|apply|arrive|present|show|keep|make|ensure|note|remember|collect|report|update)\b/i.test(s);
    if (hasVerb && hasModal) {
      const clean = s.replace(/\s+/g, ' ').trim();
      if (clean.length <= 220 && !actions.includes(clean)) actions.push(clean);
    }
    if (actions.length >= 4) break;
  }
  return actions;
}

function findPhones(text, references) {
  // Mask out reference/account numbers first: fragments of e.g.
  // "CPW-88213-4471" otherwise look exactly like phone numbers.
  let masked = text;
  for (const r of references) masked = masked.split(r).join(' ');
  masked = masked.replace(/[A-Za-z]{1,4}-\d[\d-]*/g, ' ');
  return findAll(masked, PHONE_PATTERN)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => {
      const digits = p.replace(/\D/g, '');
      return digits.length >= 7 && digits.length <= 15;
    })
    // Drop things that are almost certainly dates caught by the pattern.
    .filter((p) => !/^\d{4}-\d{2}-\d{2}$/.test(p));
}

function findReferences(text) {
  const refs = [];
  for (const p of REF_PATTERNS) refs.push(...findAll(text, p));
  return [...new Set(refs)];
}

/**
 * Analyse letter text and return a plain-language summary object.
 * Returns null when the text is too short/garbled to say anything useful.
 */
export function extractSummary(rawText, lang = 'en') {
  const text = (rawText || '').replace(/\r\n/g, '\n').trim();
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (text.length < 25 || wordCount < 5) return null;

  const dates = DATE_PATTERNS.flatMap((p) => findAll(text, p));
  const uniqueDates = [...new Set(dates)];
  const money = findAll(text, MONEY_PATTERN);
  const references = findReferences(text);
  const phones = findPhones(text, references);
  const actions = findActions(text);
  const deadline = findDeadline(text, uniqueDates);

  return {
    what: classifyLetter(text, lang),
    actions,
    deadline,
    allDates: uniqueDates,
    money,
    phones,
    references
  };
}

/** Build the exact plain-language text that is shown and read aloud. */
export function summaryToSpeech(summary, lang = 'en') {
  if (lang === 'zh') {
    const parts = [`这封信是：${summary.what}。`];
    if (summary.actions.length) {
      parts.push(`你要做的事：${summary.actions.join(' ')}`);
    } else {
      parts.push('我们没找到明确要做的事，你可能什么都不用做。');
    }
    if (summary.deadline) parts.push(`重要的日期是 ${summary.deadline}。`);
    if (summary.money.length) parts.push(`提到的钱：${summary.money.join('、')}。`);
    if (summary.phones.length) parts.push(`可以打这个电话：${summary.phones.join('、')}。`);
    if (summary.references.length) parts.push(`你的参考号码是 ${summary.references.join('、')}，打电话时记得报这个号码。`);
    return parts.join(' ');
  }
  const parts = [`This letter is: ${summary.what}.`];
  if (summary.actions.length) {
    parts.push(`What you must do: ${summary.actions.join(' ')}`);
  } else {
    parts.push('We could not find a clear action in this letter. You may not need to do anything.');
  }
  if (summary.deadline) parts.push(`The important date is ${summary.deadline}.`);
  if (summary.money.length) parts.push(`Money mentioned: ${summary.money.join(', ')}.`);
  if (summary.phones.length) parts.push(`Phone number to call: ${summary.phones.join(', ')}.`);
  if (summary.references.length) parts.push(`Your reference number is ${summary.references.join(', ')}. Keep it handy when you call.`);
  return parts.join(' ');
}
