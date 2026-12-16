// Shared by the public reader and the private desktop reader. No network or saved queries.
(function (root) {
  'use strict';
  const fold = s => s.replace(/([_^])\{([0-9]+|[a-zA-Z])\}/g,'$1$2')
    .replace(/\^[(]([a-zA-Z]\^\d+)[)]/g,'^{$1}').normalize('NFKD')
    .replace(/[\u0300-\u036f]/g,'').replace(/[‐‑‒–—−﹣]/g,'-').toLowerCase().replace(/\s+/g,' ');
  const escape = s => s.replace(/[.*+?^$()|[\]{}\\]/g,'\\$&');
  const longest = a => [...new Set(a)].sort((x,y)=>y.length-x.length);
  // Match acronyms as words: RH must not match GRH, ERH, or an author's name.
  const bounded = (s,re) => (/^[a-z]/.test(s)?'(?<![a-z])':'') + re + (/[a-z]$/.test(s)?'(?![a-z])':'');
  // Each line is a retrieval neighborhood, not an assertion of mathematical equivalence.
  const groups = [
    '素数间隔|素数间距|质数间隔|质数间距|相邻素数之差|相邻素数的差|相邻质数的差|相邻质数之间的距离|相邻素数之间的距离|相邻素数的距离|相邻质数的距离|素数之间的间隔|素数之间的距离|相邻素数差|素数间隙|质数间隙|相邻素数的长间距|相邻素数的短间距|连续素数间有限差|素数空隙|prime gaps|prime gap|bounded gaps between primes|gaps between primes',
    '素数差|质数差|两素数之差|difference of two primes',
    '孪生素数|孪生质数|双生素数|twin primes|twin prime conjecture|twin prime',
    '素数|质数|primes|prime numbers',
    '哥德巴赫|哥德巴哈|goldbach|goldbach conjecture|goldbach’s conjecture',
    '黎曼猜想|黎曼假设|riemann hypothesis|rh',
    '广义黎曼猜想|广义黎曼假设|generalized riemann hypothesis|grh',
    '扩展黎曼猜想|扩展黎曼假设|extended riemann hypothesis|erh',
    '黎曼ζ函数|黎曼 ζ 函数|riemann zeta function|riemann zeta',
    '费马大定理|费马最后定理|fermat’s last theorem|fermat\'s last theorem|fermat last theorem|flt',
    '考拉兹|科拉茨|冰雹猜想|角谷猜想|collatz|3n+1|3x+1',
    'abc 猜想|abc猜想|abc conjecture|abc',
    '比尔猜想|beal conjecture|beal',
    'P vs NP|p 与 np|p和np|p与np|p versus np|p=np|p≠np|p ?= np',
    '朗兰兹纲领|朗兰兹计划|朗兰兹|langlands program|langlands programme|langlands','几何朗兰兹|geometric langlands',
    '傅里叶变换|傅立叶变换|fourier transform','不确定性原理|测不准原理|uncertainty principle',
    '混合时间|mixing time|mixing times','零点密度|zero density|zero-density',
    '存在性|存在解|解的存在|existence','解的爆破|解的爆炸|爆破解|爆破|爆炸解|blowup|blow-up',
    '霍奇猜想|hodge conjecture|hodge 猜想',
    '庞加莱猜想|poincare conjecture','bsd 猜想|bsd猜想|bsd|birch-swinnerton-dyer|birch and swinnerton-dyer',
    '纳维-斯托克斯|纳维斯托克斯|纳维–斯托克斯|纳维尔-斯托克斯|ns 方程|navier-stokes|navier stokes',
    '杨-米尔斯|杨米尔斯|yang-mills|yang mills','质量间隙|质量隙|mass gap',
    '开普勒猜想|开普勒|kepler conjecture|kepler','球堆积|球填充|球堆砌|球堆放|sphere packing|sphere packings|packing of spheres',
    '千禧年难题|千禧年问题|千年难题|千禧难题|millennium prize problems',
    '埃尔德什|厄尔多斯|埃尔德斯|erdos','陶哲轩|terence tao|terry tao',
    '刘维尔函数|李乌维尔函数|柳维尔函数|liouville 函数|liouville函数|liouville function|λ(n)|\\lambda(n)',
    '莫比乌斯函数|默比乌斯函数|mobius 函数|mobius function|μ(n)|\\mu(n)',
    '周拉猜想|乔拉猜想|chowla conjecture|chowla',
    'Sturm–Liouville|sturm liouville|施图姆-刘维尔|施图姆-李乌维尔|斯图姆-刘维尔|斯图姆-李乌维尔|施图姆刘维尔|斯图姆刘维尔|sl 问题|sl问题|s-l',
    '逆谱|反谱问题|谱反演|由谱确定|inverse spectral problems|inverse spectral problem|inverse spectral|inverse spectrum|inverse eigenvalue problem',
    '双谱|两组谱|两个谱|两套谱|两种谱|两条谱|两组特征值|两套特征值|two spectra',
    '谱隙|谱间隙|谱间距|特征值间隙|特征值间距|特征值之差|特征值的差|特征值差|spectral gap|spectral gaps|eigenvalue gap|eigenvalue gaps',
    '特征值比|特征值之比|特征值的比值|特征值的比|特征值比值|eigenvalue ratios|eigenvalue ratio|ratio of eigenvalues',
    '特征值|本征值|固有值|eigenvalues|eigenvalue',
    '谱数据|由谱|从谱|特征值数据|本征值数据|特征值|spectral data',
    '特征函数|本征函数|eigenfunctions|eigenfunction',
    '势函数|势能函数|零势|位势|势项|势能|potential|potentials',
    '反演|反求|反推|重构|重建未知|恢复未知|重建|恢复|还原|辨识|反问题|逆问题|逆谱|reconstruction|recover|recovery',
    '单阱|单势阱|单井|single well|single-well','密度|密度函数|density|densities','弦谱|振动弦|弦的谱|弦密度|弦的密度|vibrating string|strings',
    '边界条件|边值条件|边值问题|boundary conditions|boundary value problem',
    '狄利克雷|dirichlet','诺伊曼|neumann','罗宾边界|robin','施罗丁格|薛定谔|schrodinger',
    '拉普拉斯算子|拉普拉斯|laplacian|laplace operator','最小值|极小值|下确界|最小化|minimum',
    '极大值|最大值|上确界|最大化|maximum','上下界|上界和下界|上下限|双侧界|two-sided bounds','上界|上限|upper bound|upper bounds','下界|下限|lower bound|lower bounds',
    '唯一性|唯一确定|唯一恢复|uniqueness','稳定性|stability','渐近|渐近式|asymptotic|asymptotics',
    '拉姆齐|拉姆塞|ramsey','图兰|turan','超图|hypergraphs|hypergraph','图染色|着色数|染色数|图着色|graph coloring|chromatic number',
    '有限单群分类|有限单群的分类|cfsg|classification of finite simple groups','有限群|finite groups|finite group',
    '伽罗瓦|galois','椭圆曲线|elliptic curves|elliptic curve','有限域|有限体|finite fields|finite field',
    '类群|理想类群|class groups|class group','代数几何|algebraic geometry','代数拓扑|algebraic topology',
    '随机游走|随机漫步|random walks|random walk','布朗运动|brownian motion','伊辛模型|ising model|ising 模型',
    '随机矩阵|random matrices|random matrix','遍历论|遍历理论|ergodic theory','最优传输|最优输运|optimal transport',
    '泛函分析|functional analysis','调和分析|谐波分析|harmonic analysis','巴拿赫空间|banach 空间|banach spaces|banach space',
    '希尔伯特空间|hilbert 空间|hilbert spaces|hilbert space','不变子空间|invariant subspace problem|invariant subspace',
    '极小曲面|最小曲面|minimal surface|minimal surfaces','里奇流|ricci flow|ricci 流','截面曲率|sectional curvature',
    '图灵机|turing machine','不可判定|不可决定|undecidable|undecidability','机器学习|machine learning',
    '人工智能|ai|大模型|语言模型|llm|artificial intelligence','lean|lean4|lean 4',
    '形式化|形式证明|机器证明|机器核验|机检|计算机验证|计算机核验|形式验证|形式化证明|formal proof|formal verification|formalization|formalisation|formalized|formalised|computer checked|computer-checked',
    '独立复核|独立核查|独立核验|独立重放|独立检查|独立重编|独立验证|第三方核验|独立复现|independent verification',
    '重放|复现|重编|复算|replay|reproduction',
    '反例|反驳|否定答案|否定回答|不成立|推翻|驳倒|counterexample|counterexamples|disproof|disproved',
    '证明缺口|论证缺口|证明漏洞|论证中的漏洞|漏洞|发现缺口|一处缺口|存在缺口|证明有缺口|论证有缺口|证明中的缺口|证明有误|证明错误|证明有问题|证明中的错误|证明中的漏洞|证明的漏洞|论证错误|proof gap|gap in the proof',
    '修补|修复|补过|修正|补证|补上|补齐|补全|勘误|更正|纠错|更正稿|改证|订正|改正|替代证明|erratum|errata|correction|proof repair|corrigendum',
    '撤回|撤稿|撤销|撤下|撤掉|被撤|withdrawn|withdrawal|retracted|retraction',
    '奖项|获奖|授奖|颁奖|得奖|奖章|prize|medal|award','资助|基金项目|funding|grants',
    '开放获取|开放出版|开源出版|open access','数学大会|国际数学家大会|icm|international congress of mathematicians'
  ].map(line=>line.split('|'));
  const aliases = new Map();
  for (const group of groups) for (const term of group) if(!aliases.has(fold(term))) aliases.set(fold(term),group);
  const literal = s=>bounded(s,escape(s));
  const recognize = new RegExp(longest(aliases.keys()).map(literal).join('|'),'gu');
  const filler = /请帮我|帮我|能不能|可不可以|有没有人用|有没有|是不是|怎么样|怎样|怎么|如何|什么|哪些|有谁|是否|哪里|为何|最近|最新|近期|目前|进展|动态|相关|关于|方面|研究|报道|新闻|有关|问题|查一查|查一下|搜索|找一找|有了|有无|能否|可以|通过|利用|根据|证明了|提出了|结果|论文|定理|证据|一下|工作|以及|猜想|从中|以前|之前|先前|哪篇|几篇|降到|多少|发现|的|和|与|及|或|被|了|吗|呢|推出|(?:^|\s)(?:在|中|是|请|从|能|用|有|对|新|谁|哪|出|到)(?=\s|$)|\b(?:the|on|of|for|a|an|is|are|what|with|and|to|in|recent|latest|about)\b/g;
  const han = /[\u3400-\u9fff]/;
  const structured = /[\\^_=<>≤≥{}:/@#]|[0-9]\.[0-9]|^[\d.+-]+$|^[a-z\d]+(?:[.-][a-z\d]+){2,}$/;
  function plan(text,exact=false) {
    const raw=fold(text.trim()), clauses=[], exclude=[];
    function add(word,group,strict=false) {
      const names=group ? longest(group.map(fold)) : [word];
      const key=group?.[0] || word;
      if (!clauses.some(c=>c.key===key && c.strict===strict))
        clauses.push({key,names,word,strict});
    }
    if (exact) raw.split(/\s+/).filter(Boolean).forEach(w=>add(w,null,true));
    else {
      const plain=raw.replace(/(?:^|\s)(-?)"([^"]+)"|(?:^|\s)-([^\s\d][^\s]*)/g,(_,minus,phrase,omit)=>{
        if (minus||omit) exclude.push(omit||phrase);
        else add(phrase,null,true);
        return ' ';
      });
      const rest=plain.replace(/\S+/g,t=>{
        if(!structured.test(t)||han.test(t)||aliases.has(t))return t;
        add(t,null,true);return ' ';
      }).replace(recognize,w=>{add(w,aliases.get(w));return ' '});
      for(const token of rest.split(/[\s,，。!？?；;、]+/).filter(Boolean)){
        if(structured.test(token)){add(token,null,true);continue}
        const cleaned=token.replace(filler,' ');
        for(const t of cleaned.match(/[一-鿿]+|[^\s一-鿿]+/g)||[]){
          if (t.length<2 && raw!==t && !/[\d弦秩]/.test(t)) continue;
          add(t,null,!han.test(t));
        }
      }
      if (!clauses.length) plain.split(/\s+/).filter(Boolean).forEach(w=>add(w,null,true));
    }
    return {raw,clauses,exclude};
  }

  function pairs(s){
    const bits=[];
    for(const m of s.matchAll(/[一-鿿]{2,}|[a-z]{3,}/g)){
      const t=m[0];
      if(han.test(t)) for(let i=1;i<t.length;i++)bits.push(t.slice(i-1,i+1));
      else bits.push(t);
    }
    return bits;
  }

  // These are sparse document vectors, built only from visible reporting, never link boilerplate.
  const noise = new Set('作者 稿件 本文 证明 研究 问题 猜想 定理 结果 文章 文稿 本期 公开 稿中 新稿 尚未 论文 预印 印本 稿件 项目 证据 相关 最新 给出 使用 工作 表明 没有 是否 提出 形式 式化 机器 核验 独立 复核 条件 目前 对于 以及 一个 其中 这个 实际 如果 在于 可得 仅在 通过 这里 已经 仍需 需要 上述 之中 还有 可以 不能 存在 数学 结论 主张 情形 ai lean mathlib arxiv github zenodo hexagon math palomar theorem preprint the and for this from with that frac left right mathbb sqrt leq log mathrm'.split(' '));
  function textBody(body){
    const lines=body.split('\n').filter(Boolean);
    if (lines.length>1 && lines[0].includes('｜')) lines.shift();
    if (lines.length>1 && / · |原始来源|^来源/.test(lines.at(-1))) lines.pop();
    return lines.join(' ');
  }
  function vector(title,body){
    const v=new Map();
    for(const [s,weight] of [[title,3],[body,1]]) {
      for(const t of pairs(s)) if(!noise.has(t)) v.set(t,(v.get(t)||0)+weight);
      for(const m of s.matchAll(recognize)){
        const key=':'+aliases.get(m[0])[0];
        v.set(key,(v.get(key)||0)+weight*2);
      }
    }
    return v;
  }
  function neighbors(docs){
    const vectors=[],df=new Map();
    for(const d of docs){
      const terms=vector(d.title,fold(textBody(d.item.body)));
      vectors.push(terms);
      for (const t of terms.keys()) df.set(t,(df.get(t)||0)+1);
    }
    const inv=new Map();
    function normalize(v){
      let sum=0;
      for(const [term,tf] of v){
        const n=df.get(term);
        if(!n || n>Math.max(5,docs.length*.35)){v.delete(term);continue}
        const x=(1+Math.log(tf))*Math.log(1+docs.length/n)*(term.startsWith(':')?1.65:1);
        sum+=x*x;v.set(term,x);
      }
      for(const [t,x] of v)v.set(t,x/Math.sqrt(sum));
      return v;
    }
    vectors.forEach((v,i)=>{
      for(const t of normalize(v).keys()){
        if(!inv.has(t))inv.set(t,[]);
        inv.get(t).push(i);
      }
    });
    function nearest(query,threshold,i,omit){
      const scores=new Map();
      for(const [term,w] of query){
        for(const j of inv.get(term)){
          if(i===j||omit?.has(docs[j].item.id))continue;
          scores.set(j,(scores.get(j)||0)+w*vectors[j].get(term));
        }
      }
      return [...scores].filter(([,s])=>s>=threshold).sort((a,b)=>b[1]-a[1]||a[0]-b[0])
        .map(([j])=>docs[j].item);
    }
    return {
      related:(i,limit,omit)=>nearest(vectors[i],.105,i,omit).slice(0,limit),
      byText(text){
        const query=normalize(vector('',fold(text)));
        const terms=[...query].sort((a,b)=>b[1]-a[1]).slice(0,12).flatMap(([t])=>
          t.startsWith(':')?aliases.get(fold(t.slice(1))).map(fold):[t]);
        return {text,byText:true,results:nearest(query,.1),...highlight(longest(terms),new Set(terms))};
      }
    };
  }

  // One capturing group is required by the reader's formula-aware highlighter.
  function highlight(terms,boundaries){
    const pattern=terms.length?new RegExp('('+terms.map(t=>{
      const re=escape(t).replace(/-/g,'[-‐‑‒–—−﹣]')
        .replace(/[eo]/g,s=>s==='e'?'[eéèêë]':'[oöóòôő]');
      return boundaries.has(t)?bounded(t,re):re;
    }).join('|')+')','giu'):null;
    return {pattern,formula:s=>pattern && fold(s).search(pattern)!==-1};
  }

  // Each field can cast one vote for a concept, regardless of how many spellings it uses.
  function votes(docs,c,exact) {
    const scores=new Float32Array(docs.length), terms=new Set();
    const pattern=c.names.length>1 ? new RegExp(c.names.map(literal).join('|'),'u') : null;
    const grams=!c.strict&&!pattern&&c.word.length>=4 ? [...new Set(pairs(c.word))] : [];
    let count=0;
    docs.forEach(({title,body,meta,section},i)=>{
      // A shared issue heading can name several unrelated results. Only literal
      // search should retrieve the entire section on the strength of that heading.
      let weight=0;
      for(const [s,w] of [[title,6],[body,2.4],[exact?section+' '+meta:meta,0.85]]){
        // A citation or the archived original must not double-count a visible hit.
        if(weight && w<1)break;
        const hit=pattern?s.match(pattern)?.[0]:s.includes(c.word)?c.word:null;
        if(hit){
          weight+=w*(hit===c.word?1.1:1);
          terms.add(hit);
        }
      }
      if(!weight && grams.length){
        const parts=grams.filter(g=>title.includes(g)||body.includes(g));
        // A multiword Chinese query may occur in a different order in the story.
        if(parts.length>=Math.max(2,grams.length*.55)){
          weight=parts.reduce((n,t)=>n+(title.includes(t)?3:1.35),0)/grams.length;
          parts.forEach(t=>terms.add(t));
        }
      }
      if(weight){scores[i]=weight;count++}
    });
    return {scores,terms,idf:Math.log(1+(docs.length+.5)/(count+.5))};
  }

  function create(items){
    const index=new Map();
    const docs=items.map((item,i)=>{
      index.set(item.id,i);
      const title=fold(item.title),body=fold(item.body),meta=fold(item.meta||'');
      return {item,title,body,meta,section:fold(item.section||''),all:title+' '+body+' '+meta};
    });
    let near=null,cache;
    function similar(item,limit=3,omit=new Set()){
      if(!index.has(item.id))return [];
      if(!near)near=neighbors(docs);
      return near.related(index.get(item.id),limit,omit);
    }
    function byText(text){
      if(!text.trim())return search('');
      if(cache?.text===text && cache.byText)return cache;
      if(!near)near=neighbors(docs);
      cache=near.byText(text);
      return cache;
    }
    function search(text,exact=false){
      if(cache?.text===text && cache.exact===exact)return cache;
      const {raw,clauses,exclude}=plan(text,exact);
      const cols=clauses.map(c=>votes(docs,c,exact));
      const terms=longest(clauses.flatMap((c,i)=>c.names.length>1?c.names:[...cols[i].terms]));
      const ranked=[];
      docs.forEach((d,i)=>{
        if(exclude.some(t=>d.all.includes(t)))return;
        const titleMatch=raw && d.title.includes(raw);
        let total=0;
        for(let j=0;j<cols.length;j++){
          const {scores,idf}=cols[j];
          if(!scores[i] && (exact || clauses.length===1 || !titleMatch))return;
          total+=idf*scores[i];
        }
        // Reward an exact whole title, especially on identifiers and specific names.
        if(titleMatch)total+=d.title===raw?15:3;
        ranked.push({item:d.item,total});
      });
      if(raw)ranked.sort((a,b)=>b.total-a.total);
      const labels=clauses.map(c=>c.key).concat(exclude.map(t=>'排除 '+t));
      const boundaries=new Set(clauses.filter(c=>!c.strict).flatMap(c=>c.names));
      cache={text,exact,labels,...highlight(terms,boundaries),results:ranked.map(r=>r.item)};
      return cache;
    }
    return {search,similar,byText};
  }

  // Take complete sentences so a preview never starts inside a formula.
  function snippet(body,pattern){
    const lines=root.DigestMath?root.DigestMath.lines(body).join('\n'):body;
    const sentences=lines.split(/\n+|(?<=[。！？；])/).map(s=>s.trim()).filter(Boolean);
    if(!pattern)return sentences[0]||'';
    let best='',max=0;
    for(const s of sentences){
      const n=new Set(s.match(pattern)).size;
      if(n>max){best=s;max=n}
    }
    return best;
  }
  const api={create,fold,snippet,plan};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.DigestSearch=api;
})(globalThis);
