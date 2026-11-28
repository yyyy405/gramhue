// ブラウザー上で英文を品詞解析するライブラリと、英語の軽量モデルを読み込む。
const winkNLP = require("wink-nlp");
const model = require("wink-eng-lite-web-model");

// 閲覧ページのコンテンツスクリプトから品詞解析器を使えるようにする。
window.nlp = winkNLP(model);
