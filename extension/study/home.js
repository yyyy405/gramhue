// Studyのトップ画面で、出題できる文の数と難易度別の成績を表示する。
import { difficultyLabels } from "./progress.js";

document.addEventListener("DOMContentLoaded", () => {
  const countElement = document.getElementById("sentence-count");
  const hintElement = document.getElementById("count-hint");
  const startButton = document.getElementById("start-quiz");
  const scoreList = document.getElementById("quiz-scores");
  const previousScores = document.getElementById("previous-scores");
  const previousScoreList = document.getElementById("previous-score-list");

  // クイズが出題対象とする条件で、保存済みの英文を数える。
  function renderCount(sentences = []) {
    const count = sentences.filter(item => item && typeof item.text === "string" && Array.isArray(item.words) && item.words.length >= 6).length;
    countElement.textContent = String(count);
    hintElement.textContent = count ? "取り込んだ文からランダムに出題します。" : "英文のあるページを開くと、6単語以上の文を取り込みます。";
  }

  // 正答率は回答済みの難易度について計算し、表示時に整数へ丸める。
  function renderScores(list, scores = {}) {
    const rows = Object.entries(difficultyLabels).map(([difficulty, label]) => {
      const row = document.createElement("div");
      const name = document.createElement("dt");
      const detail = document.createElement("dd");
      const score = scores[difficulty];
      name.textContent = label;
      detail.textContent = score?.answered
        ? `${score.answered}問中${score.correct}問正解（${Math.round(score.correct / score.answered * 100)}%）`
        : "未回答";
      row.append(name, detail);
      return row;
    });
    list.replaceChildren(...rows);
  }

  // Flesch Reading Ease 導入前の成績は、回答履歴がある場合に表示する。
  function renderPreviousScores(scores = {}) {
    previousScores.hidden = !Object.values(scores).some(score => score.answered > 0);
    renderScores(previousScoreList, scores);
  }

  chrome.storage.local.get({ studySentences: [], fleschQuizScores: {}, quizScores: {} }, ({ studySentences, fleschQuizScores, quizScores }) => {
    renderCount(studySentences);
    renderScores(scoreList, fleschQuizScores);
    renderPreviousScores(quizScores);
  });
  // 別のタブでの英文取り込みや回答を、表示中の画面にも反映する。
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.studySentences) renderCount(changes.studySentences.newValue);
    if (changes.fleschQuizScores) renderScores(scoreList, changes.fleschQuizScores.newValue);
    if (changes.quizScores) renderPreviousScores(changes.quizScores.newValue);
  });
  startButton.addEventListener("click", () => {
    window.location.href = "quiz/index.html";
  });
});
