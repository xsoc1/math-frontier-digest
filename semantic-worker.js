'use strict';
// One same-origin, single-threaded WASM session. No query leaves this worker.
importScripts('wordpiece.js','ort.wasm.min.js');
ort.env.wasm.numThreads=1;
// Use .js for the ES module so static servers that mislabel .mjs still serve JavaScript.
ort.env.wasm.wasmPaths={mjs:new URL('ort-wasm-simd-threaded.js',self.location.href).href};
let model;
async function initialize(){
  const [weights,vocab]=await Promise.all(['bge-zh-v1.onnx','bge-vocab.txt'].map(async name=>{
    const r=await fetch(name);
    if(!r.ok)throw Error(name+' HTTP '+r.status);
    return name.endsWith('.txt')?r.text():r.arrayBuffer();
  }));
  const session=await ort.InferenceSession.create(new Uint8Array(weights),{executionProviders:['wasm']});
  return {session,encode:bgeTokenizer(vocab)};
}
self.onmessage=async({data:{id,text}})=>{
  try{
    const {session,encode}=await (model??=initialize());
    const ids=encode(text,true);
    const tensor=x=>new ort.Tensor('int64',BigInt64Array.from(x,BigInt),[1,ids.length]);
    const output=await session.run({
      input_ids:tensor(ids),attention_mask:tensor(ids.map(()=>1)),token_type_ids:tensor(ids.map(()=>0))
    });
    const cls=output.last_hidden_state.data.slice(0,512);
    self.postMessage({id,cls},[cls.buffer]);
  }catch(e){
    self.postMessage({id,error:String(e.message||e)});
  }
};
