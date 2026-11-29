// 閲覧ページで英文の色分け、日本語の英訳、Study用の英文収集を行う。
console.info("Mixed Translator 1.0.1 content.js loaded");

// かなを含むテキストを翻訳候補にする。日本語ページでは漢字だけのテキストも対象にする。
const japaneseKana = /[\u3040-\u30ff]/;
const japaneseCharacters = /[\u3040-\u30ff\u3400-\u9fff]/;
const japanesePage = document.documentElement.lang.toLowerCase().startsWith("ja");
const shouldTranslate = text => japaneseKana.test(text) || (japanesePage && japaneseCharacters.test(text));
let translatorReady;
// 複数のテキストから翻訳が必要になったときに初期化処理を共有する。
function getTranslator() {
  if (!translatorReady) translatorReady = prepareTranslator();
  return translatorReady;
}

async function prepareTranslator() {
  // Chrome内蔵の翻訳モデルで、ページのテキストを端末内で英訳する。
  if (!("Translator" in self)) return null;
  const options = { sourceLanguage: "ja", targetLanguage: "en" };
  try {
    const availability = await Translator.availability(options);
    if (availability === "unavailable") return null;
    if (availability === "available") return Translator.create(options);
    // モデルの取得が必要な場合は、ボタン操作を受けて初期化を始める。
    return new Promise(resolve => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mix-translate-start";
      button.textContent = "日本語を英語にする";
      button.addEventListener("click", async () => {
        button.disabled = true;
        button.textContent = "翻訳を準備中…";
        try {
          const translator = await Translator.create(options);
          button.remove();
          resolve(translator);
        } catch (error) {
          console.warn("翻訳を準備できませんでした:", error);
          button.textContent = "翻訳を利用できません";
          resolve(null);
        }
      }, { once: true });
      document.body.append(button);
    });
  } catch (error) {
    console.warn("翻訳を利用できません:", error);
    return null;
  }
}

// winkNLPの品詞タグを、単語の見た目を指定するCSSクラスに対応づける。
const posClass = {
  ADJ: "mix-pos-adj",
  ADP: "mix-pos-adp",
  ADV: "mix-pos-adv",
  AUX: "mix-pos-verb",
  CCONJ: "mix-pos-conj",
  DET: "mix-pos-det",
  INTJ: "mix-pos-intj",
  NOUN: "mix-pos-noun",
  PART: "mix-pos-det",
  PRON: "mix-pos-noun",
  PROPN: "mix-pos-noun",
  SCONJ: "mix-pos-conj",
  VERB: "mix-pos-verb"
};
// 名詞と代名詞など、複数の品詞で共有する色設定のグループを定義する。
const posGroups = {
  NOUN: "noun", PROPN: "noun", PRON: "noun",
  VERB: "verb", AUX: "verb", ADJ: "adj", ADV: "adv", ADP: "adp",
  CCONJ: "conj", SCONJ: "conj", DET: "det", PART: "det", INTJ: "intj"
};
const posColorDefaults = { noun: true, verb: true, adj: true, adv: true, adp: true, conj: true, det: true, intj: true };
const posColorChoices = {
  noun: "#255f90", verb: "#9a4549", adj: "#2c704e",
  adv: "#70509a", adp: "#9a5d2d", conj: "#846c28",
  det: "#536273", intj: "#914d73"
};
let posColorEnabled = { ...posColorDefaults };
let posColorSelections = { ...posColorChoices };

// 品詞のグループに応じた文字色と背景色を、単語を囲むspanに設定する。
function applyPosColor(span) {
  const group = posGroups[span.dataset.pos];
  const disabled = posColorEnabled[group] === false;
  span.classList.toggle("mix-pos-color-off", disabled);
  span.style.setProperty("color", disabled ? "inherit" : `var(--mix-pos-${group}-color)`, "important");
  span.style.setProperty("background-color", disabled ? "transparent" : `color-mix(in srgb, var(--mix-pos-${group}-color) 18%, white)`, "important");
}

// CSS変数を更新し、すでに色分けした単語にも設定を適用する。
function updateExistingColors() {
  for (const [group, color] of Object.entries(posColorSelections)) {
    document.documentElement.style.setProperty(`--mix-pos-${group}-color`, color);
  }
  document.querySelectorAll("span.mix-translation-pos").forEach(applyPosColor);
}

// 初回は既定値に保存済みの設定を重ね、以降はポップアップからの変更を反映する。
chrome.storage.local.get({ posColorEnabled: posColorDefaults, posColorSelections: posColorChoices }, (saved) => {
  posColorEnabled = { ...posColorDefaults, ...saved.posColorEnabled };
  posColorSelections = { ...posColorChoices, ...saved.posColorSelections };
  updateExistingColors();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.posColorEnabled) {
    posColorEnabled = { ...posColorDefaults, ...changes.posColorEnabled.newValue };
  }
  if (changes.posColorSelections) {
    posColorSelections = { ...posColorChoices, ...changes.posColorSelections.newValue };
  }
  if (changes.posColorEnabled || changes.posColorSelections) updateExistingColors();
});

// 元の空白や句読点を保ち、品詞が分かった単語を色分け用のspanで囲む。
function colorizeTextNode(node, text) {
  const nlp = window.nlp;
  if (!nlp || !node.parentNode || !/[A-Za-z]/.test(text)) {
    setText(node, text);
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

    appendGeneratedText(fragment, text.slice(cursor, start));
    const tag = token.out(nlp.its.pos);
    const className = posClass[tag];
    if (className && /[A-Za-z]/.test(word)) {
      const span = document.createElement("span");
      span.className = `mix-translation-pos ${className}`;
      span.dataset.pos = tag;
      span.textContent = word;
      span.title = tag;
      applyPosColor(span);
      generatedNodes.add(span);
      fragment.append(span);
      colored = true;
    } else {
      appendGeneratedText(fragment, word);
    }
    cursor = start + word.length;
  });

  // 解析結果を原文に対応づけられない場合は、テキストとして表示する。
  if (!aligned || !colored) {
    setText(node, text);
    return;
  }

  appendGeneratedText(fragment, text.slice(cursor));
  node.parentNode.replaceChild(fragment, node);
}

// 拡張が生成・更新したノードを記録し、DOMの監視で同じ処理が繰り返されるのを防ぐ。
const generatedNodes = new WeakSet();
const rewrittenText = new WeakMap();
function appendGeneratedText(fragment, text) {
  const node = document.createTextNode(text);
  generatedNodes.add(node);
  fragment.append(node);
}
function setText(node, text) {
  if (node.nodeValue === text) return;
  rewrittenText.set(node, text);
  node.nodeValue = text;
}

// テキストノードを親要素ごとにまとめ、親要素が画面に近づくまで処理を待つ。
const elementToTextNodesMap = new Map();

async function processTextNodes(textNodes) {
  for (let node of textNodes) {
    if (!node.isConnected) continue;
    const originalText = node.nodeValue;
    if (originalText.trim() === '') continue;
    let text = originalText;
    if (shouldTranslate(originalText)) {
      const translator = await getTranslator();
      if (!translator) continue;
      try {
        const leading = originalText.match(/^\s*/)[0];
        const trailing = originalText.match(/\s*$/)[0];
        text = leading + await translator.translate(originalText.trim()) + trailing;
      } catch (error) {
        console.warn("日本語の翻訳に失敗しました:", error);
        continue;
      }
    }
    // 翻訳の待機中にページ側で書き換わったテキストを上書きしないようにする。
    if (node.isConnected && node.nodeValue === originalText && /[A-Za-z]/.test(text)) {
      colorizeTextNode(node, text);
    }
  }
}

// 画面の上下500pxまで近づいた要素について、保留していたテキストを処理する。
const observer = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const element = entry.target;
      
      // 処理を開始した要素は監視リストから外す。
      obs.unobserve(element);
      
      const textNodes = elementToTextNodesMap.get(element);
      if (textNodes) {
        elementToTextNodesMap.delete(element);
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

// 表示用のテキストを監視対象に登録する。入力欄やスクリプトなどは対象外とする。
function registerTextNode(node) {
  if (generatedNodes.has(node) || !node.nodeValue || !/[A-Za-z\u3040-\u30ff\u3400-\u9fff]/.test(node.nodeValue)) return;
  const parent = node.parentElement;
  if (!parent || parent.closest('script, style, noscript, textarea, select, option, svg, [contenteditable], .mix-translation-pos, .mix-translate-start')) return;
  if (!elementToTextNodesMap.has(parent)) {
    elementToTextNodesMap.set(parent, []);
    observer.observe(parent);
  }
  const nodes = elementToTextNodesMap.get(parent);
  if (!nodes.includes(node)) nodes.push(node);
}

// 初回のページ全体と、後から追加された要素の両方を同じ手順で調べる。
function registerTree(root) {
  if (generatedNodes.has(root)) return;
  if (root.nodeType === Node.TEXT_NODE) return registerTextNode(root);
  if (root.nodeType !== Node.ELEMENT_NODE || root.matches('.mix-translation-pos, .mix-translate-start')) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) registerTextNode(node);
}

// 最初の表示に加え、ページが後から追加・変更するテキストも監視する。
function setupLazyTranslation() {
  registerTree(document.body);
  new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.type === 'characterData') {
        const node = mutation.target;
        if (rewrittenText.get(node) === node.nodeValue) {
          rewrittenText.delete(node);
          continue;
        }
        registerTextNode(node);
      } else {
        mutation.addedNodes.forEach(registerTree);
      }
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
}

// ページを開いた時点の本文からStudyの問題候補を収集する。表示状態による絞り込みは行わない。
function collectStudySentences() {
  if (!window.nlp) return;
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
      // 品詞と文中での文字位置を記録し、出題画面で対象語だけに下線を付けられるようにする。
      window.nlp.readDoc(text).tokens().each(token => {
        const value = token.out();
        const start = text.indexOf(value, cursor);
        if (start < 0) return;
        cursor = start + value.length;
        const pos = token.out(window.nlp.its.pos);
        if (/^[A-Za-z][A-Za-z'-]*$/.test(value) && ['NOUN', 'PROPN', 'PRON', 'VERB', 'AUX', 'ADJ', 'ADV', 'ADP', 'CCONJ', 'SCONJ', 'DET'].includes(pos)) {
          words.push({ text: value, pos, start, end: start + value.length });
        }
      });
      if (words.length >= 6) candidates.push({ text, words });
    }
  }
  if (!candidates.length) return;
  // 以前の問題候補と今回の候補をまとめ、末尾の200文を端末内に保存する。
  chrome.storage.local.get({ studySentences: [] }, ({ studySentences }) => {
    const merged = [...studySentences, ...candidates].slice(-200);
    chrome.storage.local.set({ studySentences: merged });
  });
}

// 全体スイッチの状態はページ読み込み時に確認する。
chrome.storage.local.get({ extensionEnabled: true }, ({ extensionEnabled }) => {
  if (!extensionEnabled) return;
  collectStudySentences();
  setupLazyTranslation();
});
