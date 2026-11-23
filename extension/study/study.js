document.addEventListener("DOMContentLoaded", () => {
  const sentenceElement = document.getElementById("sentence");
  const choicesElement = document.getElementById("choices");
  const nextButton = document.getElementById("next");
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
  let answer = null;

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
    const sentence = sentences[Math.floor(Math.random() * sentences.length)];
    const word = sentence.words[Math.floor(Math.random() * sentence.words.length)];
    answer = word.pos;
    const otherPositions = Object.keys(labels).filter(pos => pos !== answer);
    const options = [answer];
    while (options.length < 4 && otherPositions.length) {
      const index = Math.floor(Math.random() * otherPositions.length);
      options.push(otherPositions.splice(index, 1)[0]);
    }
    options.sort(() => Math.random() - 0.5);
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
      button.addEventListener("click", () => {
        chrome.storage.local.set({ pendingQuizResult: {
          correct: pos === answer,
          chosenPos: pos,
          answerPos: answer,
          word: word.text,
          sentence: sentence.text
        } }, () => {
          window.location.href = "../result.html";
        });
      });
      choicesElement.append(button);
    });
  }

  nextButton.addEventListener("click", nextQuestion);
  chrome.storage.local.get({ studySentences: [] }, ({ studySentences }) => {
    sentences = studySentences.filter(item => item && typeof item.text === "string" && Array.isArray(item.words) && item.words.length >= 6);
    nextQuestion();
  });
});
