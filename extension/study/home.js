document.addEventListener("DOMContentLoaded", () => {
  const countElement = document.getElementById("sentence-count");
  const hintElement = document.getElementById("count-hint");
  const startButton = document.getElementById("start-quiz");

  function renderCount(sentences = []) {
    const count = sentences.filter(item => item && typeof item.text === "string" && Array.isArray(item.words) && item.words.length >= 6).length;
    countElement.textContent = String(count);
    hintElement.textContent = count ? "取り込んだ文からランダムに出題します。" : "英文のあるページを開くと、6単語以上の文を取り込みます。";
  }

  chrome.storage.local.get({ studySentences: [] }, ({ studySentences }) => renderCount(studySentences));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.studySentences) renderCount(changes.studySentences.newValue || []);
  });
  startButton.addEventListener("click", () => {
    window.location.href = "quiz/index.html";
  });
});
