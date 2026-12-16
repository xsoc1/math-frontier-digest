// Same BERT WordPiece input for the offline indexer and browser query encoder.
(function(root){
  'use strict';
  function tokenizer(vocabulary){
    const vocab=new Map(vocabulary.trimEnd().split(/\r?\n/).map((token,i)=>[token,i]));
    if(vocab.size!==21128||vocab.get('[SEP]')!==102)throw Error('模型词表不完整');
    function pieces(word){
      const chars=Array.from(word),ids=[];
      if(chars.length>100)return [100];
      for(let i=0;i<chars.length;){
        let j=chars.length,id;
        for(;j>i;j--){
          id=vocab.get((i?'##':'')+chars.slice(i,j).join(''));
          if(id!==undefined)break;
        }
        if(id===undefined)return [100];
        ids.push(id);i=j;
      }
      return ids;
    }
    return (text,query=false)=>{
      const ids=[101];
      // Normalize mathematical typography and Latin case identically on both sides.
      const plain=((query?'为这个句子生成表示以用于检索相关文章：':'')+text)
        .normalize('NFKC').toLowerCase().replace(/[\p{Cc}\p{Cf}]/gu,' ')
        .replace(/([\p{Script=Han}\p{P}\x21-\x2f\x3a-\x40\x5b-\x60\x7b-\x7e])/gu,' $1 ');
      for(const word of plain.split(/\s+/)){
        if(!word)continue;
        ids.push(...pieces(word));
        if(ids.length>=511)break;
      }
      return ids.slice(0,511).concat(102);
    };
  }
  if(typeof module==='object'&&module.exports)module.exports=tokenizer;
  else root.bgeTokenizer=tokenizer;
})(globalThis);
