// 保存済みの英文から、指定された単語の品詞を当てる問題を作る。
import { saveQuizResult } from "./progress.js";
import { rateQuizSentence } from "./readability.bundle.js";

document.addEventListener("DOMContentLoaded", () => {
  const sentenceElement = document.getElementById("sentence");
  const choicesElement = document.getElementById("choices");
  const nextButton = document.getElementById("next");
  const saveError = document.getElementById("save-error");
  // 解析で得た品詞タグを日本語の選択肢と表示色に対応づける。
  const labels = {
    ADJ: "形容詞", ADP: "前置詞", ADV: "副詞", AUX: "助動詞",
    CCONJ: "等位接続詞", DET: "限定詞", NOUN: "名詞", PRON: "代名詞",
    PROPN: "固有名詞", SCONJ: "従属接続詞", VERB: "動詞", NUM: "数詞"
  };
  const colorGroups = {
    ADJ: "adj", ADP: "adp", ADV: "adv", AUX: "verb", CCONJ: "conj",
    DET: "det", NOUN: "noun", PRON: "noun", PROPN: "noun", SCONJ: "conj", VERB: "verb", NUM: "num"
  };
  let sentences = [];
  let submitting = false;

  // 保存中はボタンを無効にして、二重回答や出題の切り替えを防ぐ。
  function setSubmitting(value) {
    submitting = value;
    nextButton.disabled = value;
    for (const choice of choicesElement.querySelectorAll("button")) {
      choice.disabled = value;
    }
  }

  function showEmpty() {
    sentenceElement.textContent = "";
    const message = document.createElement("span");
    message.className = "empty";
    message.textContent = "まだ問題がありません。英語の文章があるページを開いてから、もう一度Studyページを開いてください。";
    sentenceElement.append(message);
    choicesElement.replaceChildren();
  }

  function nextQuestion() {
    if (!sentences.length) return showEmpty();
    saveError.hidden = true;
    // まず英文を選び、その文の品詞判定済みの単語から出題する語を選ぶ。
    const sentence = sentences[Math.floor(Math.random() * sentences.length)];
    const word = sentence.words[Math.floor(Math.random() * sentence.words.length)];
    const answer = word.pos;
    // 正解に重複のない誤答候補を加え、表示順を混ぜる。
    const otherPositions = Object.keys(labels).filter(pos => pos !== answer);
    const options = [answer];
    while (options.length < 4 && otherPositions.length) {
      const index = Math.floor(Math.random() * otherPositions.length);
      options.push(otherPositions.splice(index, 1)[0]);
    }
    options.sort(() => Math.random() - 0.5);
    // 英文の読みやすさを測り、保存した文字位置で出題する語だけを囲む。
    const rating = rateQuizSentence(sentence.text);
    sentenceElement.replaceChildren(
      document.createTextNode(sentence.text.slice(0, word.start)),
      Object.assign(document.createElement("span"), { className: "target-word", textContent: word.text }),
      document.createTextNode(sentence.text.slice(word.end))
    );
    sentenceElement.setAttribute("aria-label", `下線の単語「${word.text}」の品詞を選んでください。 ${sentence.text}`);
    choicesElement.replaceChildren();
    options.forEach(pos => {
      const label = labels[pos];
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.className = `pos-choice pos-${colorGroups[pos] || "other"}`;
      button.addEventListener("click", async () => {
        if (submitting) return;
        setSubmitting(true);
        saveError.hidden = true;

        try {
          // 選択した品詞と解析時の品詞を比較し、難易度とともに記録する。
          await saveQuizResult({
            correct: pos === answer,
            chosenPos: pos,
            answerPos: answer,
            word: word.text,
            sentence: sentence.text,
            ...rating
          });
        } catch (error) {
          console.warn("クイズの成績を保存できませんでした。", error);
          setSubmitting(false);
          saveError.hidden = false;
          button.focus();
          return;
        }
        window.location.href = "../result.html";
      });
      choicesElement.append(button);
    });
  }

  nextButton.addEventListener("click", nextQuestion);
  // 「戻る」で回答済みの画面がキャッシュから復元されたら、次の問題を表示する。
  window.addEventListener("pageshow", event => {
    if (event.persisted && submitting) {
      setSubmitting(false);
      nextQuestion();
    }
  });
  chrome.storage.local.get({ studySentences: [] }, ({ studySentences }) => {
    sentences = studySentences.filter(item => item && typeof item.text === "string" && Array.isArray(item.words) && item.words.length >= 6);
    nextQuestion();
  });
});
