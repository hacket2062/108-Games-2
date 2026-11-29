import { EnglishQuestion, GradeLevel, SemesterId } from '../../types/game';

// Stable IDs keep shop questions compatible with the existing learning notebook.
const WORDS = [
  [['milk','牛奶','🥛'],['apple','蘋果','🍎'],['bread','麵包','🍞'],['book','書','📖'],['water','水','💧'],['bag','袋子','🛍️']],
  [['juice','果汁','🧃'],['banana','香蕉','🍌'],['egg','雞蛋','🥚'],['pen','筆','🖊️'],['cake','蛋糕','🍰'],['hat','帽子','🧢']],
  [['rice','米飯','🍚'],['orange','柳橙','🍊'],['pencil','鉛筆','✏️'],['cookie','餅乾','🍪'],['tea','茶','🍵'],['umbrella','雨傘','☂️']],
  [['sandwich','三明治','🥪'],['notebook','筆記本','📓'],['cheese','起司','🧀'],['soap','肥皂','🧼'],['bottle','瓶子','🍶'],['salad','沙拉','🥗']],
  [['yogurt','優格','🥣'],['envelope','信封','✉️'],['toothbrush','牙刷','🪥'],['newspaper','報紙','📰'],['towel','毛巾','🧻'],['ticket','票券','🎫']],
  [['cereal','穀片','🥣'],['detergent','洗衣精','🧴'],['battery','電池','🔋'],['receipt','收據','🧾'],['medicine','藥品','💊'],['postcard','明信片','🏞️']],
] as const;
const SENTENCES = [
  ['I like milk.','我喜歡牛奶。','I need a bag.','我需要一個袋子。'],
  ['This is my pen.','這是我的筆。','I want some juice.','我想要一些果汁。'],
  ['Can I have some bread?','我可以要一些麵包嗎？','How much is this book?','這本書多少錢？'],
  ['There are two apples in my bag.','我的袋子裡有兩顆蘋果。','She is buying a sandwich.','她正在買三明治。'],
  ['I bought some bread yesterday.','我昨天買了一些麵包。','This bag is bigger than that one.','這個袋子比那個大。'],
  ['Please bring your own bag to reduce waste.','請自備購物袋以減少垃圾。','If it rains, I will buy an umbrella.','如果下雨，我會買一把傘。'],
] as const;
const MASS_NOUNS = new Set(['milk','bread','water','juice','rice','tea','cheese','soap','yogurt','cereal','detergent','medicine']);
const nounPhrase=(word:string)=>`${MASS_NOUNS.has(word)?'some':/^[aeiou]/.test(word)?'an':'a'} ${word}`;

export const SHOP_ICONS: Record<string,string> = Object.fromEntries(WORDS.flat().map(([word,,icon])=>[word,icon]));
export const ENGLISH_SHOP_QUESTIONS: EnglishQuestion[] = [];
for (let g=1; g<=6; g++) {
  const grade=g as GradeLevel;
  for (const semester of ['upper','lower'] as SemesterId[]) {
    const vocabulary=WORDS[g-1];
    for (let i=0; i<vocabulary.length; i++) {
      const [word,meaning]=vocabulary[i];
      const choices=Array.from({length:4},(_,j)=>vocabulary[(i+j)%vocabulary.length][0]);
      ENGLISH_SHOP_QUESTIONS.push({id:`shop-g${g}-${semester}-word${i}`,grade,semester,subject:'english',type:'listen',
        prompt:`顧客點單：「${nounPhrase(word)}, please.」請找出需要的商品。`,answer:word,hint:`顧客想找${meaning}。`,explanation:`${word} 的意思是「${meaning}」。`,knowledgeTag:'商店生活單字',
        payload:{mode:'listen',speakText:`${nounPhrase(word).replace(/^./,s=>s.toUpperCase())}, please.`,zhMeaning:meaning,choices,correctIndex:0}});
    }
    const [sentence,meaning]=semester==='upper'?SENTENCES[g-1].slice(0,2):SENTENCES[g-1].slice(2,4);
    ENGLISH_SHOP_QUESTIONS.push({id:`shop-g${g}-${semester}-sentence`,grade,semester,subject:'english',type:'spell',
      prompt:`替顧客整理留言：「${meaning}」依序點選單字，組成完整句子。`,answer:sentence,hint:meaning,explanation:`${sentence}（${meaning}）`,knowledgeTag:'商店句子排序',
      payload:{mode:'spell',speakText:sentence,zhMeaning:meaning,word:sentence,distractorLetters:[]}});
    const word=vocabulary[semester==='upper'?0:1][0];
    const reading=g<=2?`I want ${nounPhrase(word)}.`:`I'm looking for ${nounPhrase(word)}. Can you help me find it?`;
    ENGLISH_SHOP_QUESTIONS.push({id:`shop-g${g}-${semester}-reading`,grade,semester,subject:'english',type:'fill',
      prompt:`閱讀顧客留言：${reading}`,answer:word,hint:'留意留言裡想要的物品。',explanation:`顧客需要的是 ${word}（${vocabulary[semester==='upper'?0:1][1]}）。`,knowledgeTag:'商店閱讀理解',
      payload:{mode:'fill',speakText:reading,zhMeaning:'選出留言裡需要的商品。',choices:vocabulary.slice(0,4).map(v=>v[0]),correctIndex:semester==='upper'?0:1}});
  }
}
