// 難易度の内部キーと、Study・結果画面に共通の表示名を定義する。
export const difficultyLabels = {
  basic: "基礎",
  standard: "標準",
  advanced: "発展"
};

// 保存済みの英文から、現在は出題対象外の数詞を取り除く。
export function eligibleQuizSentences(sentences) {
  return sentences
    .filter(item => item && typeof item.text === "string" && Array.isArray(item.words))
    .map(item => ({ ...item, words: item.words.filter(word => word.pos !== "NUM") }))
    .filter(item => item.words.length >= 6);
}

const resultKey = "pendingQuizResult";

export function saveQuizResult(result) {
  // 複数タブで同時に回答しても、成績の読み取りと加算を一件ずつ行う。
  return navigator.locks.request("fleschQuizScores", async () => {
    const { fleschQuizScores } = await chrome.storage.local.get({ fleschQuizScores: {} });
    const score = fleschQuizScores[result.difficulty] ?? { correct: 0, answered: 0 };
    fleschQuizScores[result.difficulty] = {
      correct: score.correct + Number(result.correct),
      answered: score.answered + 1
    };

    // 集計は拡張のローカルストレージに保存し、直近の回答詳細はタブ内で結果画面に渡す。
    const previousResult = sessionStorage.getItem(resultKey);
    sessionStorage.setItem(resultKey, JSON.stringify(result));
    try {
      await chrome.storage.local.set({ fleschQuizScores });
    } catch (error) {
      // 集計の保存に失敗したら、タブ内の回答詳細も保存前の状態に戻す。
      if (previousResult === null) sessionStorage.removeItem(resultKey);
      else sessionStorage.setItem(resultKey, previousResult);
      throw error;
    }
  });
}

export async function getQuizResult() {
  const result = sessionStorage.getItem(resultKey);
  if (result !== null) return JSON.parse(result);

  // 旧版は回答詳細を拡張のローカルストレージに保存していた。
  const { pendingQuizResult } = await chrome.storage.local.get({ pendingQuizResult: null });
  return pendingQuizResult;
}
