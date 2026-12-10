import './style.css';
import { extractSummary, summaryToSpeech } from './extract.js';
import { SAMPLE_BILL, SAMPLE_HOSPITAL } from './samples.js';

const $ = (id) => document.getElementById(id);

const els = {
  text: $('letter-text'),
  photo: $('letter-photo'),
  ocrStatus: $('ocr-status'),
  explain: $('btn-explain'),
  message: $('input-message'),
  result: $('result-section'),
  read: $('btn-read'),
  stopRead: $('btn-stop-read'),
  what: $('sum-what'),
  do: $('sum-do'),
  when: $('sum-when'),
  money: $('sum-money'),
  call: $('sum-call'),
  ref: $('sum-ref'),
  original: $('original-text'),
  largeText: $('btn-large-text'),
  contrast: $('btn-contrast')
};

let currentSpeechText = '';

// ---------- Display options ----------
els.largeText.addEventListener('click', () => {
  const on = document.documentElement.classList.toggle('large-text');
  els.largeText.setAttribute('aria-pressed', String(on));
});
els.contrast.addEventListener('click', () => {
  const on = document.body.classList.toggle('high-contrast');
  els.contrast.setAttribute('aria-pressed', String(on));
});

// ---------- Samples ----------
$('btn-sample-bill').addEventListener('click', () => {
  els.ocrStatus.textContent = '';
  els.text.value = SAMPLE_BILL;
  explain();
});
$('btn-sample-hospital').addEventListener('click', () => {
  els.ocrStatus.textContent = '';
  els.text.value = SAMPLE_HOSPITAL;
  explain();
});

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

els.photo.addEventListener('change', async () => {
  const file = els.photo.files && els.photo.files[0];
  if (!file) {
    els.ocrStatus.textContent = '';
    return;
  }
  els.ocrStatus.textContent =
    !ocrUsedBefore && !ocrPrefetchDone
      ? 'Reading your photo… The first photo takes longer while the reading engine downloads. Please keep this page open and wait — on a slow connection this can take a few minutes.'
      : 'Reading your photo… this can take up to a minute. Please wait.';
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
      els.ocrStatus.textContent =
        'We could not read that photo clearly. Please try a clearer photo in good light, or paste the letter text instead.';
      return;
    }
    els.text.value = text;
    els.ocrStatus.textContent = 'Photo read. Check the text below, then tap “Explain this letter”.';
    explain();
  } catch (err) {
    console.error('OCR failed:', err);
    els.ocrStatus.textContent =
      'Sorry — reading the photo did not work on this device. Please paste or type the letter text instead; that always works.';
  }
});

// ---------- Explain ----------
els.explain.addEventListener('click', explain);

function explain() {
  stopReading();
  const raw = els.text.value;
  const summary = extractSummary(raw);

  if (!summary) {
    els.result.hidden = true;
    els.message.textContent =
      'Hmm, we could not understand that. Please paste the words from the letter (a few lines is enough), or try one of the samples above.';
    els.text.focus();
    return;
  }
  els.message.textContent = '';

  els.what.textContent = summary.what;

  if (summary.actions.length) {
    els.do.innerHTML = '';
    const ul = document.createElement('ul');
    for (const a of summary.actions) {
      const li = document.createElement('li');
      li.textContent = a;
      ul.appendChild(li);
    }
    els.do.appendChild(ul);
  } else {
    els.do.textContent =
      'No clear action found. This letter may be for information only — but if you are worried, call the number on the letter and ask.';
  }

  if (summary.deadline) {
    const extra =
      summary.allDates.length > 1
        ? ` (other dates in the letter: ${summary.allDates.filter((d) => d !== summary.deadline).join(', ')})`
        : '';
    els.when.textContent = summary.deadline + extra;
  } else {
    els.when.textContent = 'No date found in this letter.';
  }

  els.money.textContent = summary.money.length
    ? summary.money.join(', ')
    : 'No money amount found in this letter.';

  els.call.textContent = summary.phones.length
    ? summary.phones.join(', ')
    : 'No phone number found in this letter. Look for one on the letter itself.';

  els.ref.textContent = summary.references.length
    ? summary.references.join(', ')
    : 'No reference number found.';

  els.original.textContent = raw.trim();
  currentSpeechText = summaryToSpeech(summary);

  els.result.hidden = false;
  els.result.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- Read aloud (Web Speech API) ----------
function stopReading() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  els.stopRead.disabled = true;
}

els.read.addEventListener('click', () => {
  if (!('speechSynthesis' in window)) {
    els.message.textContent = 'Sorry, reading aloud is not available in this browser.';
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(currentSpeechText);
  utter.rate = 0.92; // a little slower is easier to follow
  utter.onend = () => (els.stopRead.disabled = true);
  utter.onerror = () => (els.stopRead.disabled = true);
  els.stopRead.disabled = false;
  window.speechSynthesis.speak(utter);
});
els.stopRead.addEventListener('click', stopReading);
