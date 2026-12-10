// Interface language strings (English / 中文).
//
// Interface chrome and explanation templates are translated. Letter OCR
// and extraction stay tuned for English letters either way; in Chinese
// mode a Chinese action summary is generated from the extracted fields
// and shown first, with the letter's own English words kept below it.

export const STRINGS = {
  en: {
    tagline: 'Official letters, in plain words.',
    biggerText: 'Bigger text',
    highContrast: 'High contrast',
    step1Title: 'Show us your letter',
    step1Hint: 'Pick one way — whichever is easiest for you:',
    privacyLine: 'Don’t worry — your letter never leaves this phone.',
    photoBtn: 'Take a photo, or choose one',
    photoTipsTitle: 'For a clear photo:',
    photoTip1: 'Lay the letter flat — get the whole page in',
    photoTip2: 'Bright light, and no shadows on the page',
    photoTip3: 'Hold steady until the words look sharp',
    dividerOr: 'or',
    pasteLabel: 'Paste or type the letter text here',
    pastePlaceholder: 'Paste the words from your letter here…',
    explainBtn: 'Explain this letter',
    sampleLabel: 'No letter handy? Try a sample:',
    sampleBill: 'Electricity bill',
    sampleHospital: 'Hospital appointment',
    step2Title: 'Here is what it means',
    readAloud: 'Read it aloud',
    reading: 'Reading…',
    stop: 'Stop',
    whatLabel: 'What this letter is',
    doLabel: 'What you must do',
    whenLabel: 'By when',
    moneyLabel: 'How much',
    callLabel: 'Who to call',
    refLabel: 'Reference number (quote this when you call)',
    originalSummary: 'See the letter text we used',
    printBtn: 'Print this summary',
    againBtn: 'Explain another letter',
    privacyTitle: 'Your letter stays private',
    privacyBody:
      'NoticeHelper works entirely inside your phone or computer. Your letter is <strong>never sent anywhere</strong> — there is no account, no sign-up, and no cost.',
    footer: 'NoticeHelper — built to help everyone understand official letters.',
    emptyInput:
      'The box above is empty. Take a photo first, or paste the words from your letter, then tap “Explain this letter”.',
    garbledInput:
      'Hmm, we could not understand that. Please paste the words from the letter (a few lines is enough), or try one of the samples below.',
    originalWords: 'The letter’s own words:',
    noAction:
      'No clear action found. This letter may be for information only — but if you are worried, call the number on the letter and ask.',
    noDate: 'No date found in this letter.',
    otherDates: (dates) => ` (other dates in the letter: ${dates})`,
    otherMoney: (amounts) => `Other amounts in the letter: ${amounts}`,
    noMoney: 'No money amount found in this letter.',
    noPhone: 'No phone number found in this letter. Look for one printed on the letter itself.',
    noRef: 'No reference number found.',
    ocrReadingFirst:
      'Reading your photo… The first photo takes longer while the reading engine downloads. Please keep this page open and wait — on a slow connection this can take a few minutes.',
    ocrReading: 'Reading your photo… this can take up to a minute. Please wait.',
    ocrDone:
      'Photo read — here is what it means below. If any words look wrong, fix them in the box above and tap “Explain this letter” again.',
    ocrUnreadable:
      'We could not read that photo clearly. Please try a clearer photo in good light, or paste the letter text instead.',
    ocrFailed:
      'Sorry — reading the photo did not work on this device. Please paste or type the letter text instead; that always works.',
    speechUnavailable: 'Sorry, reading aloud is not available in this browser.',
    copy: 'Copy',
    copied: 'Copied',
  },
  zh: {
    tagline: '用大白话，讲清官方信件。',
    biggerText: '字大一点',
    highContrast: '对比强一点',
    step1Title: '把信给我看',
    step1Hint: '选一个最方便的方法：',
    privacyLine: '放心：你的信不会离开这部手机。',
    photoBtn: '拍照，或选一张照片',
    photoTipsTitle: '拍得清楚的小窍门：',
    photoTip1: '把信放平，整封信都拍进去',
    photoTip2: '光线亮一点，不要有影子挡住字',
    photoTip3: '手拿稳，等字清楚了再拍',
    dividerOr: '或者',
    pasteLabel: '把信上的字粘贴到这里',
    pastePlaceholder: '把信上的字粘贴到这里…',
    explainBtn: '帮我看懂这封信',
    sampleLabel: '手边没信？先试一封示例：',
    sampleBill: '电费单',
    sampleHospital: '医院预约信',
    step2Title: '这封信的意思是',
    readAloud: '读给我听',
    reading: '正在读…',
    stop: '停',
    whatLabel: '这是什么信',
    doLabel: '你要做的事',
    whenLabel: '什么时候之前',
    moneyLabel: '多少钱',
    callLabel: '打给谁',
    refLabel: '参考号码（打电话时报这个）',
    originalSummary: '看看我们用的信件原文',
    printBtn: '打印这份说明',
    againBtn: '再看一封信',
    privacyTitle: '你的信是私密的',
    privacyBody:
      'NoticeHelper 完全在你的手机或电脑里运行。你的信<strong>不会被发送到任何地方</strong>——没有账号，不用注册，也不收费。',
    footer: 'NoticeHelper —— 帮每个人看懂官方信件。',
    emptyInput: '上面的框是空的。请先拍照，或者把信上的字粘贴进来，再点「帮我看懂这封信」。',
    garbledInput: '嗯，我们没看懂这段字。请把信上的字粘贴进来（几行就够），或者试试下面的示例。',
    originalWords: '信里的原话（英文）：',
    noAction: '没找到明确要做的事。这封信可能只是通知你一声——如果不放心，打信上的电话问问。',
    noDate: '这封信里没找到日期。',
    otherDates: (dates) => `（信里还有其他日期：${dates}）`,
    otherMoney: (amounts) => `信里还有其他金额：${amounts}`,
    noMoney: '这封信里没提到钱。',
    noPhone: '这封信里没找到电话号码。看看信纸上印的号码。',
    noRef: '没找到参考号码。',
    ocrReadingFirst:
      '正在读你的照片…第一次会慢一点，因为要下载阅读工具。请不要关掉这个页面，耐心等一等，网慢的话可能要几分钟。',
    ocrReading: '正在读你的照片…最多一分钟，请稍等。',
    ocrDone: '照片读好了，下面就是这封信的意思。如果有字看错了，在上面的框里改一改，再点一次「帮我看懂这封信」。',
    ocrUnreadable: '这张照片看不清楚。请在光线好的地方重新拍一张，或者把信上的字粘贴进来。',
    ocrFailed: '对不起，这部手机读不了照片。请把信上的字粘贴或打进来，这个方法一定行。',
    speechUnavailable: '对不起，这个浏览器不能朗读。',
    copy: '复制',
    copied: '已复制',
  },
};

export function t(lang, key) {
  return (STRINGS[lang] && STRINGS[lang][key]) ?? STRINGS.en[key] ?? key;
}

/** Fill every [data-i18n] element's text (and [data-i18n-placeholder]). */
export function applyStaticStrings(lang) {
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = t(lang, el.dataset.i18n);
  }
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
    el.placeholder = t(lang, el.dataset.i18nPlaceholder);
  }
  for (const el of document.querySelectorAll('[data-i18n-html]')) {
    el.innerHTML = t(lang, el.dataset.i18nHtml);
  }
}
