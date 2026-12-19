'use strict';
const $=id=>document.getElementById(id);
const el=(tag,t,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!=null)n.textContent=t;return n};
function icon(name){
 const ns='http://www.w3.org/2000/svg', v=document.createElementNS(ns,'svg'),u=document.createElementNS(ns,'use');
 u.setAttribute('href','#'+name);v.setAttribute('aria-hidden','true');v.append(u);return v
}
function btn(t,handler,cls,ico){let b=el('button',t,cls);b.onclick=handler;if(ico)b.prepend(icon(ico));return b}
const num=n=>n.toLocaleString('zh-CN'), slot=s=>({am:'早报',pm:'晚报',sp:'补漏专刊'})[s];
let timer;
function notify(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2200)}
function draw(){
 const cv=$('wave'), w=cv.clientWidth,h=cv.clientHeight,r=Math.min(devicePixelRatio,2);
 if(!w||!h)return;
 cv.width=w*r;cv.height=h*r;
 const ctx=cv.getContext('2d');ctx.scale(r,r);
 const line=(axis,ind,steps,n)=>{
  ctx.beginPath();
  for(let j=0;j<=steps;j++){
   const t=axis?j/steps:ind/n,v=axis?ind/n:j/steps;
   const x=(t-.5)*5.9, y=(v-.5)*3.9;
   const z=Math.cos(2.35*x+.7*y)*Math.exp(-.28*(x*x+y*y))+.36*Math.sin(x-y*1.39);
   const px=w*(.6+.18*x-.071*y),py=h*(.57+.13*y-.081*x-.45*z);
   if(!j)ctx.moveTo(px,py);else ctx.lineTo(px,py)
  }
  ctx.strokeStyle=axis?'rgba(114,210,255,'+(.25+.63*ind/n)+')':'rgba(90,158,253,.45)';
  ctx.lineWidth=axis?.95:.72;ctx.stroke()
 };
 for(let i=0;i<=54;i++)line(true,i,160,54);
 for(let i=0;i<=94;i++)line(false,i,75,94)
}
draw();window.addEventListener('resize',draw);
const sources={'arxiv.org':'arXiv','github.com':'GitHub','raw.githubusercontent.com':'GitHub','leanprover.zulipchat.com':'Lean Zulip','hexagonmath.org':'Hexagon','zenodo.org':'Zenodo','palomar-registry.org':'Palomar','data.palomar-registry.org':'Palomar','doi.org':'DOI','x.com':'X'};
function link(u){
 const loc=new URL(u),host=loc.hostname.replace(/^www\./,''),label=sources[host]||'其他来源';
 const id=loc.pathname.match(/\d{4}\.\d{4,5}/)?.[0];
 let key=u,name=sources[host]||host;
 if((label==='arXiv'||label==='Hexagon')&&id){key=label+':'+id;name+=' '+id}
 if(label==='GitHub'){key='github:'+loc.pathname.split('/').slice(1,3).join('/').toLowerCase();name+=' · '+(loc.pathname.includes('/blob/')?'文件':loc.pathname.includes('/releases')?'发布':loc.pathname.includes('/commit/')?'提交':'项目')}
 if(label==='Zenodo'||(label==='DOI'&&u.includes('zenodo.'))){
  const zid=u.match(/(?:records?\/|zenodo\.)(\d+)/)?.[1];
  if(zid){key='zenodo:'+zid;name='Zenodo '+zid}
 }
 if(loc.protocol!=='https:')throw new Error('来源链接格式不正确');
 return {name,key,label,u}
}
function area(s){
 if(/Sturm|谱理论|逆谱|谱问题|谱分析|边值/.test(s))return '谱理论'
 if(/开放|难[题点]|千禧|黎曼|猜想/.test(s))return '开放问题'
 if(/Zulip/i.test(s))return 'Lean Zulip'
 if(/形式化|核验|证明助手|Lean/i.test(s))return '形式化'
 if(/AI|人工智能|数学推理/.test(s))return 'AI 与数学'
 if(/机构|奖项|出版|学会|会议|政策|资助/.test(s))return '数学界动态'
 if(/未验证|线索|传闻/.test(s))return '研究线索'
 return '数学研究'
}
const data=window.DIGEST;
if(!data){$('error').hidden=false;$('error').textContent='未载入报道数据，请刷新页面。';throw Error('Missing digest')}
const tags={ai:'纯 AI 稿',other:'其他'};
const categoryButtons=document.querySelectorAll('#authorship button');
let category='';
const items=data.stories.map(([day,s,n,title,sec,body,urls,authorship])=>{
 const links=urls.map(link),topic=area(sec);
 return {id:day+'-'+s+'-'+n,issue:day+'-'+s,day,s,n,title,sec,body,links,topic,authorship,section:sec+' '+topic,meta:[...urls,...links.map(l=>l.key)].join(' ')}
});
const byId=new Map(items.map(x=>[x.id,x]));
try{DigestUpdates.index(data,byId);DigestUpdates.setup($('change'))}
catch(e){$('error').hidden=false;$('error').textContent='报道与结论状态未同步，请刷新页面。';throw e}
const directory=DigestDirectory.reader({openStory:openRelated,share:true});
directory.load(data.entities,items);
$('directoryBtn').onclick=()=>directory.show('directory',$('q').value.trim());
const engine=DigestSearch.create(items);
const issues=data.issues, first=issues[0],last=issues[issues.length-1];
const issueOrder=new Map(issues.map(([day,s],i)=>[day+'-'+s,i]));
$('edition').textContent='更新至 '+first[0]+' '+slot(first[1]);
$('span').textContent=last[0]+' 至 '+first[0]+'   ·   '+num(issues.length)+' 期日报';
let favorites=new Set();
try{favorites=new Set(JSON.parse(localStorage.getItem('math-frontier-stars')||'[]').filter(id=>byId.has(id)))}catch{}
const size=20, mobile=()=>matchMedia('(max-width:760px)').matches;
let mode='all',edition='',page=0,chosen='',found=[],hits,scrollYBefore=0;
function highlighted(node,text){
 if(window.DigestMath) DigestMath.append(node,text,hits.pattern,hits.formula);
 else node.textContent=text;
}
function setHash(id){history.replaceState(null,'',location.pathname+location.search+(id?'#'+id:''))}
function choose(id,open=true,focus=''){
 const d=byId.get(id);if(!d)return;
 chosen=id;
 document.querySelectorAll('.item').forEach(b=>b.classList.toggle('chosen',b.id===id));
 const article=$('reader');article.replaceChildren();
 const back=btn('返回列表',()=>{document.body.classList.remove('show');setHash('');window.scrollTo(0,scrollYBefore)},'back');
 const top=el('div',null,'row'),meta=el('div',null,'meta'),actions=el('div',null,'actions');
 meta.append(el('span',d.topic,'badge'),el('span',d.day+' '+slot(d.s)+' · 第 '+d.n+' 条 · '+tags[d.authorship]));
 const starring=favorites.has(id);
 const star=btn(starring?'已收藏':'收藏',()=>{
  if(starring)favorites.delete(id);else favorites.add(id);
  try{localStorage.setItem('math-frontier-stars',JSON.stringify([...favorites]))}catch{notify('浏览器未允许保存，收藏仅本次有效')}
  if(mode==='saved'&&starring){list();return}
  $('stars').textContent=favorites.size||'';const y=article.scrollTop;choose(id,false,focus);article.scrollTop=y
 },starring?'on':'','bookmark');
 star.setAttribute('aria-pressed',String(starring));
 const copy=btn('复制链接',async()=>{
  const url=new URL(location.href);url.hash=id;
  try{await navigator.clipboard.writeText(url.href);notify('已复制这条报道的链接')}catch{prompt('复制这条报道的链接',url.href)}
 },'','share');
 actions.append(star,copy);top.append(meta,actions);
 const h=el('h2');highlighted(h,d.title);
 const panel=DigestUpdates.panel({...d,focus},next=>choose(next,true,id));
 article.append(back,top);
 if(DigestUpdates.revised(d))article.append(panel,h);
 else article.append(h,panel);
 article.append(directory.barFor(d,id=>directory.show(id)));
 let lines=(window.DigestMath?DigestMath.lines(d.body):d.body.split(/\n+/)).map(s=>s.trim()).filter(Boolean);
 if(lines[0]===d.title)lines.shift();
 const tail=lines.at(-1);
 if(lines.length>=3&&tail.length<115&&!/[。？！；]/.test(tail)&&/(原始来源|来源|核验根|Zulip|原帖|论文原文|版本记录|发布说明|Zenodo|固定源码|GitHub|原文|项目|arXiv| · )/i.test(tail)&&!/(?:未|待|仅|核查|自述|证据|状态)/.test(tail))lines.pop();
 lines.forEach((line,i)=>{
  let p=el('p',null,!i&&line.length<240&&(/[｜]|作者|日期/.test(line))?'by':'');
  highlighted(p,line);article.append(p)
 });
 if(d.links.length){
  const h=el('h3','原始来源');h.prepend(icon('book'));const refs=el('div',null,'sources');
  const used=new Map();
  d.links.forEach(l=>{
   const n=(used.get(l.name)||0)+1;used.set(l.name,n);
   const a=el('a',l.name+(n>1?' '+n:''));a.title=l.u;a.href=l.u;a.rel='noopener noreferrer';a.target='_blank';a.prepend(icon('share'));refs.append(a)
  });
  article.append(h,refs)
 }
 const keys=new Set(d.links.filter(l=>l.key!==l.u).map(l=>l.key));
 const linked=new Set(d.updates.map(u=>u.id));
 const related=items.filter(z=>z.id!==d.id&&!linked.has(z.id)&&z.links.some(l=>keys.has(l.key)));
 function linksTo(group,heading,stories){
  if(!stories.length)return;
  group.append(el('h3',heading));
  for(const z of stories){
   const b=btn('',()=>openRelated(z),'related'), t=el('span');
   highlighted(t,z.title);DigestUpdates.badge(t,z);b.append(z.day+'　',t);group.append(b)
  }
 }
 linksTo(article,'同源报道',related.slice(0,6));
 const more=el('div');article.append(more);
 const recommend=()=>{
  if(more.isConnected)linksTo(more,'相近报道',engine.similar(d,3,new Set([...linked,...related.map(z=>z.id)])))
 };
 if(window.requestIdleCallback)requestIdleCallback(recommend);else setTimeout(recommend,40);
 article.append(btn('阅读 '+d.day+' '+slot(d.s)+' 的全部报道',()=>setEdition(d.issue),'readIssue','cal'));
 article.scrollTop=0;
 if(open){
  setHash(id);
  if(mobile()){
   if(!document.body.classList.contains('show'))scrollYBefore=window.scrollY;
   document.body.classList.add('show');$('reader').scrollIntoView()
  }
 }
}
function openRelated(d){
 clear();list(d.id);choose(d.id);if(!mobile())$(d.id)?.scrollIntoView({block:'nearest'})
}
let request=0;
async function list(target=''){
 const id=++request;
 document.body.classList.remove('show');
 for(const k of ['all','dates','saved'])$(k).classList.toggle('current',mode===k);
 $('stars').textContent=favorites.size||'';
 const q=$('q').value.trim(),source=$('src').value;
 const method=$('method').value;
 const status=$('understood');
 status.removeAttribute('aria-busy');
 if(q&&method==='semantic'){
  status.hidden=false;status.setAttribute('aria-busy','true');
  status.textContent=Semantic.loading();
  try{
   const result=await Semantic.search(q,items,items[0].id+'-'+items.length);
   if(id!==request)return;
   hits=result;
  }catch(e){
   if(id!==request)return;
   console.error(e);
   status.removeAttribute('aria-busy');
   status.textContent=Semantic.failure+' 下方仍为上次结果。';
   status.append(btn('重试',run),btn('用主题检索',()=>{$('method').value='smart';run()}));
   return;
  }
  status.removeAttribute('aria-busy');
 }else hits=method==='similar'?engine.byText(q):engine.search(q,method==='exact');
 const sort=$('sort');
 sort.options[0].hidden=!q;
 if(!q&&sort.value==='rank')sort.value='desc';
 status.hidden=method!=='semantic'&&(!q||hits.exact);
 status.textContent=method==='semantic'?(q?Semantic.label:Semantic.ready):hits.byText?'按标题与正文的相似度检索，不要求每个词都出现。':'检索主题：'+hits.labels.join(' · ');
 const change=$('change').value;
 const matches=hits.results.filter(d=>DigestUpdates.matches(d,change)&&(mode!=='saved'||favorites.has(d.id))&&(!edition||d.issue===edition||d.day===edition)&&(!source||d.links.some(l=>l.label===source)));
 if(hits.semantic&&matches.length>Semantic.limit)matches.length=Semantic.limit;
 const counts={'':matches.length,ai:0,other:0};
 for(const d of matches)counts[d.authorship]++;
 for(const b of categoryButtons){
  const tag=b.dataset.authorship;
  b.setAttribute('aria-pressed',String(tag===category));
  b.firstElementChild.textContent=num(counts[tag]);
 }
 found=category?matches.filter(d=>d.authorship===category):matches;
 if(sort.value!=='rank'){
  const direction=sort.value==='asc'?1:-1;
  found.sort((a,b)=>direction*(issueOrder.get(b.issue)-issueOrder.get(a.issue))||a.n-b.n)
 }
 if(target)page=Math.max(0,Math.floor(found.findIndex(d=>d.id===target)/size));
 page=Math.min(page,Math.max(0,Math.ceil(found.length/size)-1));
 $('mode').textContent=mode==='saved'?'我的收藏':edition?(edition.length===10?edition:edition.slice(0,10)+' '+slot(edition.slice(-2))):q||source||change?'筛选结果':tags[category]||'全部报道';
 $('count').textContent=num(found.length)+' 条';
 $('list').replaceChildren();
 for(let d of found.slice(page*size,(page+1)*size)){
  let b=btn('',()=>choose(d.id),'item');b.id=d.id;
  let row=el('div',null,'row'),tag=el('span',d.topic,'area');
  if(favorites.has(d.id))tag.prepend(icon('bookmark'));
  row.append(el('span',d.day+' · '+tags[d.authorship]),tag);
  const t=el('strong');highlighted(t,d.title);DigestUpdates.badge(t,d);b.append(row,t);
  if(DigestUpdates.revised(d)){
   const u=d.updates.find(x=>x.direction==='newer'&&['更正','收窄'].includes(x.kind));
   const warning=el('span',null,'hit dg-warning');
   highlighted(warning,u?.note||u?.title||'请先阅读后续说明');b.append(warning)
  }else if(q){
   const fragment=hits.semantic?Semantic.preview(d.body):DigestSearch.snippet(d.body,hits.pattern);
   if(fragment&&fragment!==d.title){
    const hit=el('span',null,'hit');highlighted(hit,fragment);b.append(hit)
   }
  }
  $('list').append(b)
 }
 $('prev').disabled=!page;$('next').disabled=(page+1)*size>=found.length;
 $('page').textContent=found.length?(page+1)+' / '+Math.ceil(found.length/size):'0 / 0';
 $('list').scrollTop=0;
 if(found.length)choose(target&&$(target)?target:found[page*size].id,false);
 else{
  $('list').append(el('div',mode==='saved'&&!favorites.size?'还没有收藏，点报道旁的书签即可加入。':'没有匹配的报道。试试更短的关键词，或重置筛选。','blank'));
  if(q&&method==='smart'&&!hits.results.length){
   const similar=btn('改用这段文字找相近报道',()=>{$('method').value='similar';run()},'related');
   const semantic=btn('试试语义检索（首次加载约 38 MB）',()=>{$('method').value='semantic';run()},'related');
   $('list').firstChild.append(similar,semantic)
  }
  $('reader').replaceChildren(btn('查看全部报道',reset,'readIssue','book'))
 }
 setHash('')
}
function clear(keepCategory=false){
 if(!keepCategory)category='';
 mode='all';edition='';page=0;$('q').value='';$('src').value='';$('change').value='';$('sort').value='desc'
}
function reset(){clear();$('method').value='smart';run()}
function setEdition(id){
 clear(id.length===10);mode='dates';edition=id;$('picker').close();list();$('mode').scrollIntoView({block:'nearest'})
}
let month='',group;
for(const day of new Set(issues.map(([date])=>date))){
 if(day.slice(0,7)!==month){
  month=day.slice(0,7);group=el('section');$('months').append(el('h3',month.slice(0,4)+' 年 '+Number(month.slice(-2))+' 月'),group)
 }
 group.append(btn(day.slice(-2)+' 日',()=>setEdition(day)))
}
$('all').onclick=$('reset').onclick=reset;
$('dates').onclick=()=>$('picker').showModal();
$('about').onclick=()=>$('info').showModal();
$('saved').onclick=()=>{clear(true);mode='saved';list()};
for(let b of document.querySelectorAll('.close'))b.onclick=()=>b.closest('dialog').close();
for(let b of document.querySelectorAll('.topics button'))b.onclick=()=>{clear(true);$('method').value=b.dataset.query?'semantic':'smart';$('q').value=b.dataset.query||b.textContent;run()};
for(let b of categoryButtons)b.onclick=()=>{category=b.dataset.authorship;page=0;list()};
for(let k of ['src','sort','change'])$(k).onchange=()=>{page=0;list()};
function run(){
 page=0;
 $('sort').value=$('q').value.trim()&&$('method').value!=='exact'?'rank':'desc';
 $('q').placeholder={semantic:Semantic.hint,smart:'试试：怎样从特征值反推出势函数？',exact:'输入原词或编号，空格表示同时包含',similar:'粘贴标题或一段摘要，找内容相近的报道'}[$('method').value];
 list()
}
$('method').onchange=run;
$('search').onsubmit=e=>{e.preventDefault();run()};
$('q').addEventListener('search',()=>{if(!$('q').value){page=0;list()}});
$('next').onclick=()=>{page++;list();if(mobile())$('mode').scrollIntoView()};
$('prev').onclick=()=>{page--;list();if(mobile())$('mode').scrollIntoView()};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|SELECT/.test(e.target.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();$('q').focus()}});
function init(){
 const id=location.hash.slice(1);clear();
 if(byId.has(id)){list(id);choose(id);if(!mobile())$(id)?.scrollIntoView({block:'nearest'})}
 else {
  list();
  if(id==='directory'||directory.index.works.has(id)||directory.index.problems.has(id))directory.show(id)
 }
}
window.addEventListener('hashchange',init);init();
