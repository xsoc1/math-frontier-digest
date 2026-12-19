/* One directory for the local reader and GitHub Pages. Only public story keys are used. */
(function(root){
'use strict';
const fold=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[‐‑‒–—−]/g,'-').trim();
const idOf=d=>[d.day,d.s||d.slot,d.n||d.pos].join('-');
const caption=d=>d.day+' '+({am:'早报',pm:'晚报',sp:'专刊'}[d.s||d.slot])+' · 第 '+(d.n||d.pos)+' 条';
function locationKey(input){
 const v=fold(input).replace(/^(?:https?:\/\/)?(?:www\.|dx\.)?doi\.org\//,'').replace(/^doi:\s*/,'');
 let m=v.match(/^(?:10\.48550\/arxiv\.|(?:arxiv:|(?:https?:\/\/)?arxiv\.org\/(?:abs|pdf|html)\/)\s*)(\d{4}\.\d{4,5})(?:v\d+)?/);
 if(m)return 'arxiv:'+m[1];
 m=v.match(/^(?:hexagon:|(?:https?:\/\/)?hexagonmath\.org\/(?:abs\/|pdf\/|html\/)?)\s*(\d{4}\.\d{4,5})/);
 if(m)return 'hexagon:'+m[1];
 m=v.match(/^(?:10\.5281\/zenodo\.|zenodo[:.]|(?:https?:\/\/)?zenodo.org\/records?\/)(\d+)/);
 if(m)return 'zenodo:'+m[1];
 m=v.match(/\bpalomar-\d{4}-\d\d-\d\d-\d{6}\b/);
 if(m)return 'palomar:'+m[0];
 m=v.match(/(?:^|\/)(10\.\d{4,9}\/[^\s?#]+)/);
 if(m)return 'doi:'+m[1].replace(/\/$/,'');
 return v.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');
}
function make(network,stories){
 const byKey=new Map(stories.map((d,i)=>[idOf(d),{d,i}]));
 const problems=new Map(),works=new Map(),byStory=new Map();
 for(const [id,name,kind,members,aliases] of network.works){
  const pages=members.map(([key,idx,version])=>{
   const item=byKey.get(key);
   if(!item)throw Error('成果与报道未同步，请刷新页面');
   return {...item,key,idx,version};
  });
  const work={id,name:name.replace(/^(?:补漏|补录|月度补漏)[｜： ]+/,'').replace(/^(?:进展：|加强|核验|对照)?\d+月\d+日(?:早报|晚报|补漏专刊)第\d+条：/,''),kind,pages,aliases,topics:[],order:pages[0].i};
  work.names=fold([name,...pages.map(x=>x.d.title)].join(' '));
  work.codes=aliases.map(fold);
  work.primary=pages.filter(x=>x.idx>=0).map(x=>locationKey((x.d.urls||x.d.links.map(l=>l.u))[x.idx]));
  work.sources=pages.flatMap(x=>(x.d.urls||x.d.links.map(l=>l.u)).map(locationKey));
  works.set(id,work);
  for(const {key} of pages){
   if(!byStory.has(key))byStory.set(key,[]);
   byStory.get(key).push(work);
  }
 }
 for(const [k,name,aliases,ids] of network.problems){
  const group=ids.map(w=>works.get(w)).sort((a,b)=>a.order-b.order);
  const p={id:'p-'+k,name,aliases,group,order:group[0].order,names:fold([name,...aliases].join(' '))};
  p.count=new Set(group.flatMap(w=>w.pages.map(x=>x.key))).size;
  problems.set(p.id,p);
  for(const w of group)w.topics.push(p);
 }
 const redirects=new Map(Object.entries(network.redirects||{}).map(([from,to])=>['p-'+from,'p-'+to]));
 function resolve(key){
  return problems.get(redirects.get(key)||key)||works.get(key);
 }
 function search(query){
  const term=locationKey(query).replace(/^#(?=p-)/,'');
  const q=redirects.get(term)||term;
  const words=q.split(/\s+/).filter(Boolean);
  const has=s=>words.every(w=>/^[a-z]{1,4}$/.test(w)?new RegExp('(^|[^a-z])'+w+'([^a-z]|$)').test(s):s.includes(w));
  const ps=new Set(),ws=new Set(),exact=new Set(),primary=new Set();
  for(const p of problems.values()){
   if(!q||has(p.names)||p.id===q){
    ps.add(p);
    if(q)for(const w of p.group)ws.add(w);
   }
  }
  for(const w of works.values()){
   if(!q||w.id===q||w.pages.some(x=>x.key===q)||has(w.names)||w.sources.some(has)||w.codes.some(has))ws.add(w);
   if(q&&(w.codes.includes(q)||w.id===q||w.pages.some(x=>x.key===q)))exact.add(w);
   if(q&&w.primary.includes(q))primary.add(w);
  }
  if(q&&!ps.size)for(const w of ws)for(const p of w.topics)ps.add(p);
  function score(w){return exact.has(w)?5:primary.has(w)?4:has(w.names)?3:0}
  const results=[...ws].sort((a,b)=>score(b)-score(a)||a.order-b.order);
  const isName=p=>Number(fold(p.name)===q||p.aliases.some(x=>fold(x)===q));
  const topics=[...ps].sort((a,b)=>isName(b)-isName(a)||Number(has(b.names))-Number(has(a.names))||
    (q?0:Number(b.group.length>1)-Number(a.group.length>1))||a.order-b.order);
  return {topics,results,exact,primary};
 }
 return {problems,works,byStory,search,resolve};
}
function el(tag,t,cls){
 const x=document.createElement(tag);if(t!=null)x.textContent=t;if(cls)x.className=cls;return x;
}
function btn(t,fn,cls){
 const b=el('button',t,cls);b.type='button';b.onclick=fn;return b;
}
function math(t,cls){
 const x=el('span',null,cls);if(root.DigestMath)DigestMath.append(x,t);else x.textContent=t;return x;
}
function origin(ref){
 const split=ref.indexOf(':'),k=ref.slice(0,split),value=ref.slice(split+1);
 const base={doi:'https://doi.org/',arxiv:'https://arxiv.org/abs/',zenodo:'https://zenodo.org/records/',hexagon:'https://hexagonmath.org/abs/',palomar:'https://palomar-registry.org/entry?id='};
 const name={arxiv:'arXiv ',doi:'DOI ',zenodo:'Zenodo ',hexagon:'Hexagon ',palomar:''}[k];
 if(!base[k])throw Error('未知原件标识');
 return [name+value,base[k]+value];
}
function reader({openStory,share=false}){
 const dlg=el('dialog',null,'di'),header=el('div',null,'di-head');
 dlg.setAttribute('aria-label','问题与成果');
 const bar=el('div',null,'di-bar'),box=el('input');
 box.type='search';box.maxLength=500;box.placeholder='问题名、论文标题、DOI、编号或网址';box.setAttribute('aria-label',box.placeholder);
 const tools=el('div',null,'di-filters');
 const tabs=el('div',null,'di-tabs'),list=el('div',null,'di-list'),pane=el('div',null,'di-pane'),layout=el('div',null,'di-layout');
 const left=el('div',null,'di-left'),back=btn('← 返回列表',()=>{dlg.classList.remove('di-open');box.focus()},'di-back');
 const close=btn('关闭',()=>dismiss(),'di-close');
 header.append(el('strong','问题与成果'),close);
 bar.append(box);left.append(bar,tabs,tools,list);layout.append(left,pane);dlg.append(header,layout);document.body.append(dlg);
 let index,found,tab='problems',selected,previous='',offset=0;
 let filter='';
 const buttons=[['','全部'],['trail','多次报道'],['aliases','多个标识']].map(([key,title])=>btn(title,()=>{
  filter=key;refresh()
 }));
 tools.append(...buttons);
 const ask=btn('',()=>switchTo('problems')),find=btn('',()=>switchTo('works'));
 tabs.append(ask,find);
 function dismiss(){
  if(share)history.replaceState(null,'',location.pathname+location.search+previous);
  dlg.close()
 }
 dlg.oncancel=e=>{e.preventDefault();dismiss()};
 function load(data,items){index=make(data,items)}
 function story(d){dismiss();openStory(d)}
 function show(k='directory',query=''){
  if(!dlg.open){
   previous=/^#(?:p-|w-|directory)/.test(location.hash)?'':location.hash;
   dlg.showModal();
  }
  filter='';box.value=query;found=index.search(query);
  const entity=index.resolve(k);
  tab=entity?(entity.group?'problems':'works'):(!found.topics.length||found.exact.size||found.primary.size?'works':'problems');
  if(/^(?:https?:|doi:|arxiv:|hexagon:|zenodo:|10\.)/i.test(query))tab='works';
  refresh(entity);
  if(!entity)box.focus()
 }
 function switchTo(k){tab=k;filter='';refresh()}
 box.oninput=()=>{filter='';found=index.search(box.value);
  if(!found.topics.length||found.exact.size||found.primary.size)tab='works';
  else if(!box.value.trim()||found.topics.some(p=>p.names.includes(fold(box.value))))tab='problems';
  refresh()
 };
 function refresh(active){
  tools.hidden=tab==='problems';
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(filter===['','trail','aliases'][i])));
  const group=tab==='problems'?found.topics:found.results.filter(w=>!filter||(filter==='trail'?w.pages.length>1:w.aliases.length>1));
  ask.textContent='问题 '+found.topics.length;
  find.textContent='成果与动态 '+(tab==='works'?group.length:found.results.length);
  ask.setAttribute('aria-pressed',String(tab==='problems'));find.setAttribute('aria-pressed',String(tab==='works'));
  list.replaceChildren();list.scrollTop=0;offset=0;
  if(active && group.indexOf(active)>=36) {
   const i=group.indexOf(active);group.splice(i,1);group.unshift(active);
  }
  const end=36;
  appendList(group,end);
  const current=active||group[0];
  if(current){
   draw(current,!!active);
   if(active)list.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
  }else{
   pane.replaceChildren();dlg.classList.remove('di-open');
   list.append(el('p',tab==='problems'&&found.results.length?'没有匹配的问题，切换到「成果与动态」看原文。':'没有匹配项。试试题名里的关键词或原文编号。','di-empty'));
   if(share)history.replaceState(null,'','#directory')
  }
 }
 function appendList(group,end){
  for(const x of group.slice(offset,end)){
   const row=btn('',()=>draw(x,true),'di-item');
   row.dataset.key=x.id;
   const hit=found.exact.has(x)||found.primary.has(x);
   const source=box.value.trim()&&/^(?:https?:|arxiv:|hexagon:|doi:|zenodo:|palomar-|10\.)/i.test(box.value.trim());
   const label=x.group?x.group.length+' 项成果 · '+x.count+' 篇报道':(source?(hit?'原件匹配':'关联来源'):x.kind)+' · '+x.pages.length+' 篇报道';
   row.append(math(x.name,'di-name'),el('span',label,'di-desc'));list.append(row)
  }
  offset=end;
  if(end<group.length)list.append(btn('显示更多',ev=>{ev.currentTarget.remove();appendList(group,end+36)},'di-more'))
 }
 function draw(x,expanded){
  selected=x;
  dlg.classList.toggle('di-open',expanded);
  for(const b of list.querySelectorAll('.di-item'))b.setAttribute('aria-current',String(b.dataset.key===x.id));
  if(share)history.replaceState(null,'','#'+x.id);
  const actions=el('div',null,'di-actions');
  actions.append(back);
  if(share)actions.append(btn('复制链接',async ev=>{
   const b=ev.currentTarget;
   try{await navigator.clipboard.writeText(location.href);b.textContent='已复制';setTimeout(()=>b.textContent='复制链接',1600)}
   catch{prompt('复制链接',location.href)}
  },'di-copy'));
  pane.replaceChildren(actions);
  const title=el('h2');title.append(math(x.name));pane.append(title);
  if(x.group){
   const foot=x.group.length+' 项成果 · '+x.count+' 篇报道';
   pane.append(el('div',foot+'　按最近报道排序','di-sub'));
   if(x.aliases.length)pane.append(el('div',x.aliases.join(' · '),'di-syn'));
   const shown=new Set();
   for(const w of x.group){
    const card=el('div',null,'di-entry');
    const recent=w.pages[0].d;
    const meta=el('div',null,'di-meta');
    meta.append(el('span',recent.day),el('span',recent.evidence||w.kind));
    if(recent.state&&recent.state!=='当期记录')meta.append(el('strong',recent.state));
    const heading=btn('',()=>route(w),'di-heading');heading.append(math(w.name));
    card.append(meta,heading);
    if(w.pages.length>1)card.append(el('p','最近：'+recent.title,'di-last'));
    const summary=recent.warning||recent.updates?.find(u=>u.note)?.note;
    if(summary&&!shown.has(summary)){card.append(math(summary,'di-blurb'));shown.add(summary)}
    const controls=el('div',null,'di-refs');
    controls.append(btn('查看成果 · '+w.pages.length+' 篇',()=>route(w)),btn('读最近报道 →',()=>story(recent)));
    card.append(controls);pane.append(card)
   }
  }else{
   const topics=el('div',null,'di-refs');
   for(const topic of x.topics)topics.append(btn(topic.name,()=>route(topic)));
   pane.append(topics);
   const sources=el('div',null,'di-refs');
   for(const ref of x.aliases){
    const [label,url]=origin(ref);
    const a=el('a',label+' ↗');a.href=url;a.target='_blank';a.rel='noopener noreferrer';sources.append(a)
   }
   const seen=new Set();
   for(const m of x.pages){
    const url=m.idx>=0?(m.d.urls||m.d.links.map(l=>l.u))[m.idx]:null;
    if(!url||seen.has(url)||!url.startsWith('https:')||x.codes.includes(locationKey(url)))continue;
    const a=el('a',new URL(url).hostname.replace(/^www\./,'')+(m.version?' · '+m.version.slice(0,10):'')+' ↗');
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';seen.add(url);sources.append(a)
   }
   if(sources.childElementCount>6){
    const all=el('details');
    all.append(el('summary','原件与标识 · '+sources.childElementCount),sources);
    pane.append(all)
   }else if(sources.childElementCount)pane.append(el('h3','原件与标识'),sources);
   pane.append(el('h3','报道沿革 · '+x.pages.length));
   const notes=new Set();
   for(const m of x.pages){
    const d=m.d,card=el('div',null,'di-entry');
    const meta=el('div',null,'di-meta');meta.append(el('span',caption(d)));
    if(m.version)meta.append(el('span',m.version.slice(0,12)));
    if(d.evidence)meta.append(el('span',d.evidence));
    if(d.state&&d.state!=='当期记录')meta.append(el('strong',d.state));
    const link=btn('',()=>story(d),'di-heading');link.append(math(d.title));
    const note=d.warning||d.updates?.find(x=>x.note)?.note;
    card.append(meta,link);
    if(note&&!notes.has(note)){card.append(math(note,'di-note'));notes.add(note)}
    else {const lines=d.body.split('\n').filter(Boolean);
     const body=lines.length>1&&lines[0].includes('｜')?lines[1]:lines[0];
     if(body)card.append(math(body,'di-summary'))}
    card.append(btn('阅读报道及来源 →',()=>story(d),'di-read'));pane.append(card)
   }
  }
  pane.scrollTop=0
 }
 function route(x){
  if(x.group&&tab==='problems'&&found.topics.includes(x)){draw(x,true);return}
  if(!x.group&&tab==='problems'&&selected?.group){
   const p=selected;draw(x,true);
   pane.firstChild.prepend(btn('← 返回问题',()=>draw(p,true),'di-parent'));return
  }
  show(x.id)
 }
 function barFor(d,open){
  const k=idOf(d),bar=el('div',null,'di-links');
  const refs=index?.byStory.get(k)||d.works||[];
  const used=new Set();
  for(const [n,w] of refs.entries()){
   for(const p of w.topics||w.problems||[]){
    const id=w.topics?p.id:'p-'+p.id;
    if(!used.has(id)){bar.append(btn(p.name,()=>open(id)));used.add(id)}
   }
   const id=w.id||w.work;
   let text=refs.length>1?'成果 '+(n+1):'查看成果';
   if(w.pages?.length>1)text='报道沿革 · '+w.pages.length;
   if(id)bar.append(btn(text+' →',()=>open(id),'di-detail'))
  }
  return bar
 }
 return {load,show,barFor,get index(){return index}}
}
const api={reader,make,locationKey};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.DigestDirectory=api;
})(globalThis);
