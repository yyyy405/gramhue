document.addEventListener("DOMContentLoaded", () => {
  const labels = {
    ADJ: "形容詞", ADP: "前置詞", ADV: "副詞", AUX: "助動詞",
    CCONJ: "等位接続詞", DET: "限定詞", NOUN: "名詞", PRON: "代名詞",
    PROPN: "固有名詞", SCONJ: "従属接続詞", VERB: "動詞", NUM: "数詞"
  };
  chrome.storage.local.get({ pendingQuizResult: null }, async ({ pendingQuizResult: result }) => {
    const status = document.getElementById("status");
    if (!result) {
      status.textContent = "結果を読み込めませんでした。";
      return;
    }
    status.textContent = result.correct ? "正解！" : "不正解";
    status.className = result.correct ? "correct" : "incorrect";
    document.getElementById("answer").textContent = result.correct
      ? `「${result.word}」は${labels[result.answerPos]}です。`
      : `あなたの回答：${labels[result.chosenPos]} ／ 正解：「${result.word}」は${labels[result.answerPos]}です。`;
    document.getElementById("sentence").textContent = result.sentence;
    await translateSentence(result.sentence);
  });
  document.getElementById("retry").addEventListener("click", () => {
    window.location.href = "quiz/index.html";
  });
});

async function translateSentence(sentence) {
  const output = document.getElementById("translation");
  try {
    if (!("Translator" in self)) throw new Error("unavailable");
    const availability = await Translator.availability({ sourceLanguage: "en", targetLanguage: "ja" });
    if (availability === "unavailable") throw new Error("unavailable");
    const translator = await Translator.create({ sourceLanguage: "en", targetLanguage: "ja" });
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
