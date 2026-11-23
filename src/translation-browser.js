//ウェブブラウザ上で自然言語処理を行うためのライブラリ
const winkNLP = require("wink-nlp");
const model = require("wink-eng-lite-web-model");

window.nlp = winkNLP(model);