import readability from "text-readability";

// 問題文の読みやすさを計算し、Studyで集計する難易度キーと一緒に返す。
export function rateQuizSentence(text) {
  const readabilityScore = readability.fleschReadingEase(text);
  // スコアが高いほど読みやすい。70以上を基礎、60以上70未満を標準、60未満を発展とする。
  const difficulty = readabilityScore >= 70 ? "basic" : readabilityScore >= 60 ? "standard" : "advanced";
  return { readabilityScore, difficulty };
}
