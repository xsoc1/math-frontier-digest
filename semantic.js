// Neural retrieval is deliberately independent of token hits, synonyms and TF-IDF.
(function(root){
  'use strict';
  const dim=512,stride=8+dim,limit=40;
  const key=d=>d.day+'-'+(d.slot||d.s)+'-'+(d.pos??d.n);
  function readIndex(buffer){
    const rows=new Map(),view=new DataView(buffer);
    if(buffer.byteLength<8||(buffer.byteLength-8)%stride||
       new TextDecoder().decode(new Uint8Array(buffer,0,8))!=='BGEzh001')throw Error('向量文件版本不符');
    for(let p=8;p<buffer.byteLength;p+=stride){
      const date=String(view.getUint32(p,true));
      const day=date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6);
      const slot=view.getUint16(p+4,true),pos=view.getUint16(p+6,true);
      const id=key({day,slot:['am','pm','sp'][slot],pos});
      const vec=new Int8Array(buffer,p+8,dim);
      let sq=0;
      for(let j=0;j<dim;j++)sq+=vec[j]*vec[j];
      if(slot>2||rows.has(id)||!sq)throw Error('向量记录无效');
      rows.set(id,{vec,norm:Math.sqrt(sq)});
    }
    return rows;
  }
  function rank(items,index,query){
    const len=Math.hypot(...query);
    if(!Number.isFinite(len)||!len||query.length!==dim)throw Error('查询向量异常');
    return items.map(item=>{
      const entry=index.get(key(item));
      if(!entry)throw Error('向量索引与报道不同步，请刷新后再试');
      let dot=0;
      for(let j=0;j<dim;j++)dot+=entry.vec[j]*query[j];
      return {item,score:dot/(entry.norm*len)};
    }).sort((a,b)=>b.score-a.score).map(r=>r.item);
  }

  let worker,seq=0,previous;
  const pending=new Map();
  function stop(message){
    worker?.terminate();worker=null;previous=null;
    for(const task of pending.values()){
      clearTimeout(task.timer);task.reject(Error(message));
    }
    pending.clear();
  }
  function embed(text){
    if(!worker){
      worker=new Worker('semantic-worker.js');
      worker.onerror=e=>{e.preventDefault();stop(e.message||'无法启动模型')};
      worker.onmessage=({data:{id,cls,error}})=>{
        if(error){stop(error);return}
        const task=pending.get(id);
        if(task){clearTimeout(task.timer);pending.delete(id);task.resolve(cls)}
      };
    }
    return new Promise((resolve,reject)=>{
      const id=++seq;
      const timer=setTimeout(()=>stop('加载超时'),120000);
      pending.set(id,{resolve,reject,timer});
      worker.postMessage({id,text});
    });
  }
  let indexPromise,version;
  async function search(text,items,stamp){
    if(previous?.text===text&&previous.items===items)return previous.result;
    if(!indexPromise||version!==stamp){
      version=stamp;
      indexPromise=fetch('vectors.bin?v='+encodeURIComponent(stamp),{cache:'no-cache'})
        .then(r=>{if(!r.ok)throw Error('向量文件 HTTP '+r.status);return r.arrayBuffer()})
        .then(readIndex);
    }
    try{
      const [index,cls]=await Promise.all([indexPromise,embed(text)]);
      const result={semantic:true,pattern:null,results:rank(items,index,cls)};
      previous={text,items,result};
      return result;
    }catch(err){indexPromise=null;throw err}
  }
  function preview(body){
    const lines=body.split('\n').filter(Boolean);
    return lines.length>1&&lines[0].includes('｜')?lines[1]:lines[0]||'';
  }
  const api={readIndex,rank,search,preview,limit,
    hint:'试试：听声音可以知道鼓面的形状吗？',
    ready:'输入问题后在本机计算向量。首次使用需加载约 36 MB 的模型和运行库。',
    loading:()=>worker?'正在比较报道向量…':'正在加载语义模型和索引（首次约 38 MB），查询留在本机…',
    label:'语义检索 · 在所选状态、日期和来源等范围内，最多取 '+limit+' 条相近报道，再按稿件类别筛选。相似不代表结论相同。',
    failure:'语义检索未完成。请重试或切换到主题检索。'};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Semantic=api;
})(globalThis);
