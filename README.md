# NoticeHelper

**Official letters, explained in plain words.**

NoticeHelper is a free, private web app that helps seniors and low-literacy
users understand official letters — utility bills, hospital appointment
letters, government notices. The user pastes the letter text (or takes a
photo of the letter), and NoticeHelper answers five simple questions:

- 📬 **What this letter is**
- ✔️ **What you must do**
- 📅 **By when**
- 💰 **How much**
- 📞 **Who to call** (plus the reference number to quote)

…in big, clear text, with a one-tap **read-aloud** button.

Built for the AWS **Amplify Your Ideas** hackathon, category **#social-good**.

## Who it is for

- Seniors who receive paper bills and appointment letters and find the
  formal language hard to follow.
- Low-literacy readers, and anyone reading in a second language.
- Family members and community volunteers who help them.

## Privacy by design

NoticeHelper is **100% client-side**. There is no server, no account, no
database and no API key. A letter is never uploaded anywhere:

- Text analysis is rule-based and runs in the browser (`src/extract.js`).
- Photo reading (OCR) uses [tesseract.js](https://tesseract.projectnaptha.com/),
  which also runs entirely in the browser. The OCR engine and English
  language data are self-hosted with the app (copied into `public/ocr/`
  at build time by `scripts/copy-ocr-assets.mjs`), so the deployed app
  makes no third-party requests at all.
- Read-aloud uses the browser's built-in speech synthesis.

## Features

- Paste text, or upload / photograph a letter (OCR with a paste fallback,
  photo tips up front, clear progress state while reading).
- Deterministic extraction of dates & deadlines, money amounts, phone
  numbers, reference/account numbers, and action sentences.
- Plain-language summary card with the action and deadline most prominent;
  phone numbers are tap-to-call, reference numbers have a copy button,
  and the summary can be printed for the fridge door or family.
- **English / 中文 interface toggle** (interface and explanation templates;
  letter OCR/extraction stays tuned for English letters), **bigger text**
  toggle and **high contrast** mode — all remembered on the device.
  Large tap targets; works on phone-width screens.
- Two built-in sample letters (electricity bill, hospital appointment)
  so anyone can try it in one click.
- Friendly error handling for empty or unreadable input.

## How to run

```bash
npm install
npm run dev      # local development at http://localhost:5173
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Architecture

| Piece | Choice | Why |
|---|---|---|
| Framework | Vite + vanilla JS | Minimal dependencies, tiny static output, fast loads on cheap phones |
| Extraction | Hand-written rules/regexes (`src/extract.js`) | Deterministic, explainable, zero cost, works offline, no API keys |
| OCR | tesseract.js (lazy-loaded) | Client-side only; the paste path never depends on it |
| Speech | Web Speech API (`speechSynthesis`) | Built into browsers, free |
| Output | Plain static `dist/` | Hostable on any static host |

Project layout:

```
index.html          page structure and accessible markup
src/main.js         UI wiring, OCR flow, read-aloud
src/i18n.js         English / 中文 interface strings
src/extract.js      rule-based extraction engine (pure, testable)
src/samples.js      the two built-in sample letters
src/style.css       accessibility-first styling
scripts/copy-ocr-assets.mjs
                    copies the OCR runtime assets into public/ocr/
                    (runs automatically before dev/build; the binary
                    assets are reproduced from npm dependencies and
                    are not committed to git)
```

## Deployment

Deployed on **AWS Amplify Hosting** (free tier) with Git-based CI/CD:
every push to `main` triggers a build and deploy.

- Build command: `npm run build` (the `prebuild` hook copies the OCR
  assets into `public/ocr/` first)
- Build output directory: `dist`
- No environment variables, no backend, no API keys.

Live at **https://noticehelper.amplify.app/**

## Known limitations (v1)

- Extraction is tuned for English letters with common formats; unusual
  date/money formats may be missed.
- OCR quality depends on photo quality (light, focus, flat page).
- The deadline picker prefers dates near words like "by" / "due";
  if a letter has several dates it lists the others too, so nothing is hidden.
