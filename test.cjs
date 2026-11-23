
const winkNLP = require("wink-nlp");
const model = require("wink-eng-lite-web-model");

// モデルを読み込む
const nlp = winkNLP(model);
const its = nlp.its;

// 品詞判定したい文章
const text = "I like beautiful flowers.";

// 文章を解析
const doc = nlp.readDoc(text);

// 単語・品詞・原形を表示
doc.tokens().each(token => {
  console.log({
    word: token.out(),
    pos: token.out(its.pos),
    lemma: token.out(its.lemma)
  });
});
