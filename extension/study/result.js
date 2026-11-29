// 保存された直近の回答から、正誤・品詞・英文の難易度を表示する。
import { difficultyLabels, getQuizResult } from "./progress.js";

document.addEventListener("DOMContentLoaded", async () => {
  const labels = {
    ADJ: "形容詞", ADP: "前置詞", ADV: "副詞", AUX: "助動詞",
    CCONJ: "等位接続詞", DET: "限定詞", NOUN: "名詞", PRON: "代名詞",
    PROPN: "固有名詞", SCONJ: "従属接続詞", VERB: "動詞"
  };
  document.getElementById("retry").addEventListener("click", () => {
    window.location.href = "quiz/index.html";
  });

  const status = document.getElementById("status");
  const result = await getQuizResult().catch(() => null);
  if (!result) {
    status.textContent = "結果を読み込めませんでした。";
    document.getElementById("translation-label").hidden = true;
    document.getElementById("translation").hidden = true;
    return;
  }

  status.textContent = result.correct ? "正解！" : "不正解";
  status.className = result.correct ? "correct" : "incorrect";
  const difficulty = difficultyLabels[result.difficulty];
  if (difficulty) {
    const difficultyElement = document.getElementById("difficulty");
    // Flesch Reading Ease の値がない旧版の回答には、旧基準での難易度を表示する。
    difficultyElement.textContent = Number.isFinite(result.readabilityScore)
      ? `英文の難易度：${difficulty}（Flesch Reading Ease ${result.readabilityScore}）`
      : `以前の基準での難易度：${difficulty}`;
    difficultyElement.hidden = false;
  }
  const answer = labels[result.answerPos] ?? "対象外の品詞";
  const chosen = labels[result.chosenPos] ?? "対象外の品詞";
  document.getElementById("answer").textContent = result.correct
    ? `「${result.word}」は${answer}です。`
    : `あなたの回答：${chosen} ／ 正解：「${result.word}」は${answer}です。`;
  document.getElementById("sentence").textContent = result.sentence;
  await translateSentence(result.sentence);
});

// 正誤の表示に続いて、Chrome内蔵の翻訳モデルで出題文の日本語訳を取得する。
async function translateSentence(sentence) {
  const output = document.getElementById("translation");
  try {
    if (!("Translator" in self)) throw new Error("unavailable");
    const availability = await Translator.availability({ sourceLanguage: "en", targetLanguage: "ja" });
    if (availability === "unavailable") throw new Error("unavailable");
    const translator = await Translator.create({ sourceLanguage: "en", targetLanguage: "ja" });
    // ストリーム対応時は翻訳の断片をまとめ、全文を表示する。
    if (typeof translator.translateStreaming === "function") {
      let translated = "";
      for await (const part of translator.translateStreaming(sentence)) translated += part;
      output.textContent = translated;
    } else {
      output.textContent = await translator.translate(sentence);
    }
  } catch (error) {
    output.textContent = "このブラウザーでは英語から日本語への翻訳を利用できません。";
    console.warn("クイズ文の翻訳に失敗しました:", error);
  }
}
