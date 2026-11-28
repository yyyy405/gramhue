// 閲覧ページで辞書置換と品詞の色分けを行い、Study用の英文を収集する。
console.info("Mixed Translator 1.0.1 content.js loaded");

const userSettingLevel = 2; 
const wordDictionary = [
  { ja: "私", en: "I", partOfSpeech: "pronoun", level: 1 },
  { ja: "りんご", en: "apple", partOfSpeech: "noun", level: 1 },
  { ja: "文", en: "sentence", partOfSpeech: "noun", level: 2 },
  { ja: "好き", en: "like", partOfSpeech: "adjective", level: 1 },
  { ja: "環境", en: "environment", partOfSpeech: "noun", level: 2 },
  { ja: "影響", en: "effect", partOfSpeech: "noun", level: 2 },
  { ja: "概念", en: "concept", partOfSpeech: "noun", level: 3 },
  { ja: "矛盾", en: "contradiction", partOfSpeech: "noun", level: 3 },
  { ja: "説明", en: "explanation", partOfSpeech: "noun", level: 2 }
];

const posClass = {
  ADJ: "mix-pos-adj",
  ADP: "mix-pos-adp",
  ADV: "mix-pos-adv",
  AUX: "mix-pos-verb",
  CCONJ: "mix-pos-conj",
  DET: "mix-pos-det",
  INTJ: "mix-pos-intj",
  NOUN: "mix-pos-noun",
  NUM: "mix-pos-num",
  PART: "mix-pos-det",
  PRON: "mix-pos-noun",
  PROPN: "mix-pos-noun",
  SCONJ: "mix-pos-conj",
  VERB: "mix-pos-verb"
};
const posGroups = {
  NOUN: "noun", PROPN: "noun", PRON: "noun",
  VERB: "verb", AUX: "verb", ADJ: "adj", ADV: "adv", ADP: "adp",
  CCONJ: "conj", SCONJ: "conj", DET: "det", PART: "det", NUM: "num", INTJ: "intj"
};
const posColorDefaults = { noun: true, verb: true, adj: true, adv: true, adp: true, conj: true, det: true, num: true, intj: true };
let posColorEnabled = { ...posColorDefaults };
let extensionEnabled = true;
let extensionStarted = false;

// ポップアップの設定を、すでに色分けした単語にも反映する。
function applyPosColorSettings() {
  document.querySelectorAll("span.mix-translation-pos").forEach(span => {
    span.classList.toggle("mix-pos-color-off", posColorEnabled[posGroups[span.dataset.pos]] === false);
  });
}

chrome.storage.local.get({ posColorEnabled: posColorDefaults, extensionEnabled: true }, settings => {
  posColorEnabled = { ...posColorDefaults, ...settings.posColorEnabled };
  applyPosColorSettings();
  setExtensionEnabled(settings.extensionEnabled !== false);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.posColorEnabled) {
    posColorEnabled = { ...posColorDefaults, ...changes.posColorEnabled.newValue };
    applyPosColorSettings();
  }
  if (changes.extensionEnabled) setExtensionEnabled(changes.extensionEnabled.newValue !== false);
});

// 空白や句読点を保って単語を色分けし、全体スイッチをオフにしたときのため原文を記録する。
function colorizeTextNode(node, text, originalText) {
  const nlp = window.nlp;
  if (!node.parentNode) return;
  const wrapper = document.createElement("span");
  wrapper.className = "mix-translation-block";
  wrapper.dataset.originalText = originalText;
  if (!nlp || !/[A-Za-z]/.test(text)) {
    wrapper.textContent = text;
    node.parentNode.replaceChild(wrapper, node);
    return;
  }
  const fragment = document.createDocumentFragment();
  let cursor = 0;
  let aligned = true;
  let colored = false;

  nlp.readDoc(text).tokens().each(token => {
    if (!aligned) return;

    const word = token.out();
    const start = text.indexOf(word, cursor);
    if (start < 0) {
      aligned = false;
      return;
    }

    fragment.append(document.createTextNode(text.slice(cursor, start)));
    const tag = token.out(nlp.its.pos);
    const className = posClass[tag];
    if (className && /[A-Za-z]/.test(word)) {
      const span = document.createElement("span");
      span.className = `mix-translation-pos ${className}`;
      span.dataset.pos = tag;
      if (posColorEnabled[posGroups[tag]] === false) span.classList.add("mix-pos-color-off");
      span.textContent = word;
      span.title = tag;
      fragment.append(span);
      colored = true;
    } else {
      fragment.append(document.createTextNode(word));
    }
    cursor = start + word.length;
  });

  if (!aligned || !colored) wrapper.textContent = text;
  else {
    fragment.append(document.createTextNode(text.slice(cursor)));
    wrapper.append(fragment);
  }
  node.parentNode.replaceChild(wrapper, node);
}

// 設定レベル以上の名詞を辞書から選び、対応する英単語に置き換える。
async function translateMock(text) {
  // 意図的に0.05秒待機させて処理の重さをシミュレート
  await new Promise(resolve => setTimeout(resolve, 50));
  let translatedText = text;
  
  // 辞書で名詞として登録された語だけを英訳する。
  // 長い語から処理し、短い語の置換が先に当たるのを防ぐ。
  const nouns = wordDictionary
    .filter(wordData => wordData.partOfSpeech === "noun" && wordData.level >= userSettingLevel)
    .sort((a, b) => b.ja.length - a.ja.length);

  for (const wordData of nouns) {
    const escapedWord = wordData.ja.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escapedWord, "g");
    translatedText = translatedText.replace(regex, wordData.en);
  }
  return translatedText;
}

// 親要素が画面に近づいたときに処理できるよう、親要素ごとにテキストノードをまとめる。
const elementToTextNodesMap = new Map();

// テキストを文に分けて辞書置換し、連結したテキストを品詞解析に渡す。
async function processTextNodes(textNodes) {
  for (let node of textNodes) {
    if (!extensionEnabled) return;
    const originalText = node.nodeValue;
    if (originalText.trim() === '') continue;

    const sentences = originalText.split(/(?<=[。！？.!?])/);
    let finalNodeText = ""; 
    let isChanged = false;  

    for (let sentence of sentences) {
      if (sentence.trim() === '') {
        finalNodeText += sentence;
        continue;
      }
      const translatedSentence = await translateMock(sentence);
      if (!extensionEnabled) return;
      finalNodeText += translatedSentence;
      if (sentence !== translatedSentence) {
        isChanged = true;
      }
    }

    if (extensionEnabled && (isChanged || /[A-Za-z]/.test(finalNodeText))) {
      colorizeTextNode(node, finalNodeText, originalText);
    }
  }
}

// 画面の上下500pxまで近づいた要素のテキストを処理する。
const observer = new IntersectionObserver((entries, obs) => {
  if (!extensionEnabled) return;
  entries.forEach(entry => {
    // 監視対象の要素が、指定した範囲（画面＋上下500px）に入ったか判定
    if (entry.isIntersecting) {
      const element = entry.target;
      
      // 無駄な処理を防ぐため、一度画面に入ったら監視を解除する
      obs.unobserve(element);
      
      // 紐づいていたテキストを取り出して、翻訳処理をスタート！
      const textNodes = elementToTextNodesMap.get(element);
      if (textNodes) {
        // console.log(`【表示されました】翻訳を実行します:`, element);
        processTextNodes(textNodes).catch(error => {
          console.error('テキストの品詞解析に失敗しました:', error);
        });
      }
    }
  });
}, {
  root: null,
  rootMargin: "500px 0px", // ここが重要！画面の「上下500px」まで近づいたら発火させる（ちょっと先読み）
  threshold: 0
});

// 拡張をオフにしたときは、記録した原文を表示する。
function restoreOriginalText() {
  document.querySelectorAll("span.mix-translation-block").forEach(wrapper => {
    const originalText = wrapper.dataset.originalText;
    if (originalText !== undefined) wrapper.replaceWith(document.createTextNode(originalText));
  });
}

function startExtension() {
  if (extensionStarted || !extensionEnabled) return;
  extensionStarted = true;
  collectStudySentences();
  setupLazyTranslation();
}

function stopExtension() {
  if (!extensionStarted) return;
  observer.disconnect();
  elementToTextNodesMap.clear();
  restoreOriginalText();
  extensionStarted = false;
}

function setExtensionEnabled(enabled) {
  extensionEnabled = enabled;
  if (enabled) startExtension();
  else stopExtension();
}

// ページのテキストを調べ、入力欄やスクリプトなどを除いて監視に登録する。
function setupLazyTranslation() {
  if (!extensionEnabled) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
  let node;

  while ((node = walker.nextNode())) {
    const parent = node.parentElement; // テキストを囲んでいる親タグ（<p>や<div>など）
    
    if (parent && !parent.closest('script, style, noscript, textarea, select, option, svg, [contenteditable]') && node.nodeValue.trim() !== '') {
      
      // この親タグがまだMapに登録されていなければ、初期化して監視対象にする
      if (!elementToTextNodesMap.has(parent)) {
        elementToTextNodesMap.set(parent, []);
        observer.observe(parent); // 要素が画面に近づくか監視スタート
      }
      
      // 親タグとテキストノードをセットで保存しておく
      elementToTextNodesMap.get(parent).push(node);
    }
  }
}

// Studyの問題候補を集め、重複を除いたうえで直近200文を端末内に保存する。
function collectStudySentences() {
  if (!extensionEnabled || !window.nlp) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const candidates = [];
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest('script, style, noscript, textarea, select, option, svg, [contenteditable]')) continue;
    for (const sentence of node.nodeValue.split(/(?<=[.!?])\s+|(?<=[。！？])/)) {
      const text = sentence.trim();
      if (text.length < 20 || text.length > 400) continue;
      const words = [];
      let cursor = 0;
      // 出題画面で対象語に下線を付けるため、品詞と文中の文字位置を保存する。
      window.nlp.readDoc(text).tokens().each(token => {
        const value = token.out();
        const start = text.indexOf(value, cursor);
        if (start < 0) return;
        cursor = start + value.length;
        const pos = token.out(window.nlp.its.pos);
        if (/^[A-Za-z][A-Za-z'-]*$/.test(value) && ['NOUN', 'PROPN', 'PRON', 'VERB', 'AUX', 'ADJ', 'ADV', 'ADP', 'CCONJ', 'SCONJ', 'DET', 'NUM'].includes(pos)) {
          words.push({ text: value, pos, start, end: start + value.length });
        }
      });
      if (words.length >= 6) candidates.push({ text, words });
    }
  }
  if (!candidates.length) return;
  chrome.storage.local.get({ studySentences: [] }, ({ studySentences }) => {
    if (!extensionEnabled) return;
    const knownTexts = new Set(studySentences.filter(item => item && typeof item.text === "string").map(item => item.text.toLocaleLowerCase()));
    const additions = candidates.filter(item => {
      const key = item.text.toLocaleLowerCase();
      if (knownTexts.has(key)) return false;
      knownTexts.add(key);
      return true;
    });
    const merged = [...studySentences, ...additions].slice(-200);
    chrome.storage.local.set({ studySentences: merged });
  });
}
