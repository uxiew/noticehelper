import './style.css';
import { extractSummary, summaryToSpeech, zhActionSummary, formatZhDate, splitAmounts } from './extract.js';
import { SAMPLE_BILL, SAMPLE_HOSPITAL } from './samples.js';
import { t, applyStaticStrings } from './i18n.js';

const $ = (id) => document.getElementById(id);

const els = {
  text: $('letter-text'),
  photo: $('letter-photo'),
  photoLabel: $('photo-label'),
  ocrStatus: $('ocr-status'),
  explain: $('btn-explain'),
  message: $('input-message'),
  result: $('result-section'),
  resultHeading: $('step2-heading'),
  step1Heading: $('step1-heading'),
  read: $('btn-read'),
  stopRead: $('btn-stop-read'),
  what: $('sum-what'),
  do: $('sum-do'),
  when: $('sum-when'),
  money: $('sum-money'),
  call: $('sum-call'),
  ref: $('sum-ref'),
  original: $('original-text'),
  lang: $('btn-lang'),
  langLabel: $('lang-label'),
  readLabel: $('read-label'),
  largeText: $('btn-large-text'),
  contrast: $('btn-contrast'),
  sampleBill: $('btn-sample-bill'),
  sampleHospital: $('btn-sample-hospital'),
  print: $('btn-print'),
  again: $('btn-again')
};

let currentSpeechText = '';
let lastRaw = '';
let lastSummary = null;

// ---------- Preferences (language, text size, contrast) ----------
// Remembered on this device only, so the page opens the way the user
// left it. Nothing leaves the phone.
const prefs = { lang: 'en', largeText: false, contrast: false };
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('noticehelper-prefs') || '{}'));
} catch { /* storage unavailable — defaults are fine */ }

function savePrefs() {
  try {
    localStorage.setItem('noticehelper-prefs', JSON.stringify(prefs));
  } catch { /* ignore */ }
}

function applyPrefs() {
  document.documentElement.classList.toggle('large-text', prefs.largeText);
  document.body.classList.toggle('high-contrast', prefs.contrast);
  els.largeText.setAttribute('aria-pressed', String(prefs.largeText));
  els.contrast.setAttribute('aria-pressed', String(prefs.contrast));
}

function applyLang() {
  document.documentElement.lang = prefs.lang === 'zh' ? 'zh-CN' : 'en';
  applyStaticStrings(prefs.lang);
  // The toggle always names the language you would switch to.
  els.langLabel.textContent = prefs.lang === 'zh' ? 'English' : '中文';
  if (!els.read.disabled) els.readLabel.textContent = t(prefs.lang, 'readAloud');
  // Re-render an existing result in the new language (extraction is
  // deterministic, so re-running it on the same text is safe).
  if (lastSummary && !els.result.hidden) {
    lastSummary = extractSummary(lastRaw, prefs.lang);
    renderResult(lastRaw, lastSummary, { scroll: false });
  }
}

els.lang.addEventListener('click', () => {
  prefs.lang = prefs.lang === 'zh' ? 'en' : 'zh';
  savePrefs();
  stopReading();
  applyLang();
});
els.largeText.addEventListener('click', () => {
  prefs.largeText = !prefs.largeText;
  savePrefs();
  applyPrefs();
});
els.contrast.addEventListener('click', () => {
  prefs.contrast = !prefs.contrast;
  savePrefs();
  applyPrefs();
});

// ---------- Samples ----------
for (const [btn, sample] of [
  [els.sampleBill, SAMPLE_BILL],
  [els.sampleHospital, SAMPLE_HOSPITAL]
]) {
  btn.addEventListener('click', () => {
    els.ocrStatus.textContent = '';
    els.text.value = sample;
    explain();
  });
}

// ---------- OCR (photo of a letter) ----------
// tesseract.js is loaded lazily so the paste-text path never depends on it.
//
// The self-hosted OCR assets total ~11 MB. Downloading them only when the
// first photo is chosen made that first read appear to hang for minutes on
// a slow connection, so warm the browser cache in the background once the
// page has loaded and the browser is idle. This never blocks the UI, and
// the paste/sample paths work whether or not the prefetch has finished.
const OCR_ASSETS = [
  'ocr/worker.min.js',
  'ocr/tesseract-core-simd-lstm.wasm.js',
  'ocr/tesseract-core-lstm.wasm.js',
  'ocr/eng.traineddata.gz',
];
let ocrPrefetchDone = false;
let ocrUsedBefore = false;

function prefetchOcrAssets() {
  Promise.all(
    OCR_ASSETS.map((asset) =>
      fetch(asset)
        .then((res) => res.blob())
        .catch(() => null)
    )
  ).then(() => {
    ocrPrefetchDone = true;
  });
}

if ('requestIdleCallback' in window) {
  window.requestIdleCallback(prefetchOcrAssets, { timeout: 5000 });
} else if (document.readyState === 'complete') {
  setTimeout(prefetchOcrAssets, 1000);
} else {
  window.addEventListener('load', () => setTimeout(prefetchOcrAssets, 1000));
}

// While a photo is being read, every other action is paused with a
// visible pending state — no silent clicks, no confusing half-states.
function setOcrBusy(busy) {
  els.ocrStatus.classList.toggle('busy', busy);
  els.photoLabel.classList.toggle('busy', busy);
  els.photo.disabled = busy;
  els.explain.disabled = busy;
  els.sampleBill.disabled = busy;
  els.sampleHospital.disabled = busy;
}

els.photo.addEventListener('change', async () => {
  const file = els.photo.files && els.photo.files[0];
  if (!file) {
    els.ocrStatus.textContent = '';
    return;
  }
  setOcrBusy(true);
  els.ocrStatus.textContent =
    !ocrUsedBefore && !ocrPrefetchDone
      ? t(prefs.lang, 'ocrReadingFirst')
      : t(prefs.lang, 'ocrReading');
  ocrUsedBefore = true;
  try {
    const { createWorker } = await import('tesseract.js');
    // OCR assets are self-hosted under ocr/ (copied into public/ocr/
    // at build time by scripts/copy-ocr-assets.mjs), so photo reading
    // never depends on a third-party CDN. Paths are relative to the
    // page; tesseract.js resolves them to absolute URLs.
    const worker = await createWorker('eng', 1, {
      workerPath: 'ocr/worker.min.js',
      corePath: 'ocr',
      langPath: 'ocr',
      gzip: true,
    });
    const { data } = await worker.recognize(file);
    await worker.terminate();
    const text = (data.text || '').trim();
    if (text.length < 10) {
      els.ocrStatus.textContent = t(prefs.lang, 'ocrUnreadable');
      return;
    }
    els.text.value = text;
    els.ocrStatus.textContent = t(prefs.lang, 'ocrDone');
    explain();
  } catch (err) {
    console.error('OCR failed:', err);
    els.ocrStatus.textContent = t(prefs.lang, 'ocrFailed');
  } finally {
    setOcrBusy(false);
    els.photo.value = ''; // allow choosing the same photo again
  }
});

// ---------- Explain ----------
els.explain.addEventListener('click', explain);

function explain() {
  stopReading();
  const raw = els.text.value;

  if (!raw.trim()) {
    els.result.hidden = true;
    els.message.textContent = t(prefs.lang, 'emptyInput');
    els.text.focus();
    return;
  }

  const summary = extractSummary(raw, prefs.lang);
  if (!summary) {
    els.result.hidden = true;
    els.message.textContent = t(prefs.lang, 'garbledInput');
    els.text.focus();
    return;
  }

  els.message.textContent = '';
  lastRaw = raw;
  lastSummary = summary;
  renderResult(raw, summary, { scroll: true });
}

function renderResult(raw, summary, { scroll }) {
  els.what.textContent = summary.what;

  const zhAction = prefs.lang === 'zh' ? zhActionSummary(summary) : null;
  if (zhAction || summary.actions.length) {
    els.do.innerHTML = '';
    if (zhAction) {
      // Chinese mode leads with a Chinese action sentence built from the
      // extracted fields; the letter's English words stay below as a
      // smaller quote for whoever helps check the details.
      const lead = document.createElement('p');
      lead.className = 'action-summary';
      lead.textContent = zhAction;
      els.do.appendChild(lead);
    }
    if (summary.actions.length) {
      const list = document.createElement('ul');
      for (const a of summary.actions) {
        const li = document.createElement('li');
        li.textContent = a;
        list.appendChild(li);
      }
      if (zhAction) {
        const quote = document.createElement('div');
        quote.className = 'original-quote';
        const label = document.createElement('p');
        label.className = 'original-quote-label';
        label.textContent = t(prefs.lang, 'originalWords');
        quote.appendChild(label);
        quote.appendChild(list);
        els.do.appendChild(quote);
      } else {
        els.do.appendChild(list);
      }
    }
  } else {
    els.do.textContent = t(prefs.lang, 'noAction');
  }

  if (summary.deadline) {
    const showDate = (d) =>
      prefs.lang === 'zh' ? formatZhDate(d) || d : d;
    const extra =
      summary.allDates.length > 1
        ? t(prefs.lang, 'otherDates')(
            summary.allDates
              .filter((d) => d !== summary.deadline)
              .map(showDate)
              .join(prefs.lang === 'zh' ? '、' : ', ')
          )
        : '';
    els.when.textContent = showDate(summary.deadline) + extra;
  } else {
    els.when.textContent = t(prefs.lang, 'noDate');
  }

  // The main payable amount stands alone and large; any other amounts
  // (late fees etc.) go on a smaller secondary line, and zero balances
  // are dropped — a flat list reads as if all of them must be paid.
  els.money.innerHTML = '';
  const { main: mainAmount, others: otherAmounts } = splitAmounts(summary);
  if (mainAmount) {
    const mainEl = document.createElement('span');
    mainEl.textContent = mainAmount;
    els.money.appendChild(mainEl);
    if (otherAmounts.length) {
      const othersEl = document.createElement('span');
      othersEl.className = 'money-others';
      othersEl.textContent = t(prefs.lang, 'otherMoney')(
        otherAmounts.join(prefs.lang === 'zh' ? '、' : ', ')
      );
      els.money.appendChild(othersEl);
    }
  } else {
    els.money.textContent = t(prefs.lang, 'noMoney');
  }

  // Phone numbers are tap-to-call links — no copying digits by hand.
  els.call.innerHTML = '';
  if (summary.phones.length) {
    summary.phones.forEach((phone, i) => {
      if (i > 0) els.call.appendChild(document.createTextNode(' · '));
      const a = document.createElement('a');
      a.className = 'tel-link';
      a.href = `tel:${phone.replace(/[^\d+]/g, '')}`;
      a.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h4l1.5 5L8 10.5a12.5 12.5 0 0 0 5.5 5.5l2-2.5 5 1.5v4a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z"/></svg>';
      a.appendChild(document.createTextNode(phone));
      els.call.appendChild(a);
    });
  } else {
    els.call.textContent = t(prefs.lang, 'noPhone');
  }

  // Reference numbers get a copy button, with visible confirmation.
  els.ref.innerHTML = '';
  if (summary.references.length) {
    const span = document.createElement('span');
    span.textContent = summary.references.join(', ');
    els.ref.appendChild(span);
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-btn';
    copyBtn.textContent = t(prefs.lang, 'copy');
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(summary.references.join(', '));
        copyBtn.textContent = t(prefs.lang, 'copied');
        setTimeout(() => (copyBtn.textContent = t(prefs.lang, 'copy')), 2000);
      } catch { /* clipboard unavailable — the number is on screen to read */ }
    });
    els.ref.appendChild(copyBtn);
  } else {
    els.ref.textContent = t(prefs.lang, 'noRef');
  }

  els.original.textContent = raw.trim();
  currentSpeechText = summaryToSpeech(summary, prefs.lang);

  els.result.hidden = false;
  if (scroll) {
    els.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
    els.resultHeading.focus({ preventScroll: true });
  }
}

// ---------- Print / start again ----------
els.print.addEventListener('click', () => window.print());

els.again.addEventListener('click', () => {
  stopReading();
  els.text.value = '';
  els.photo.value = '';
  els.ocrStatus.textContent = '';
  els.message.textContent = '';
  els.result.hidden = true;
  lastRaw = '';
  lastSummary = null;
  els.step1Heading.scrollIntoView({ behavior: 'smooth', block: 'start' });
  els.step1Heading.focus({ preventScroll: true });
});

// ---------- Read aloud (Web Speech API) ----------
function setReadingUI(reading) {
  els.read.disabled = reading;
  els.readLabel.textContent = t(prefs.lang, reading ? 'reading' : 'readAloud');
  els.stopRead.disabled = !reading;
}

function stopReading() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  setReadingUI(false);
}

els.read.addEventListener('click', () => {
  if (!('speechSynthesis' in window)) {
    els.message.textContent = t(prefs.lang, 'speechUnavailable');
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(currentSpeechText);
  utter.rate = 0.92; // a little slower is easier to follow
  utter.lang = prefs.lang === 'zh' ? 'zh-CN' : 'en';
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang && v.lang.toLowerCase().startsWith(prefs.lang === 'zh' ? 'zh' : 'en'));
  if (voice) utter.voice = voice;
  utter.onend = () => setReadingUI(false);
  utter.onerror = () => setReadingUI(false);
  setReadingUI(true);
  window.speechSynthesis.speak(utter);
});
els.stopRead.addEventListener('click', stopReading);

// ---------- Init ----------
applyPrefs();
applyLang();
