/* One presentation for the public excerpts and the local archive. References,
   not similarity scores, determine the links. Never render issue prose here. */
(function(root){
  'use strict';
  const choices=[
    ['','全部状态'],['affected','已更正的旧报'],['errata','更正与收窄'],
    ['debate','质疑与修补'],['checks','核验记录'],['progress','加强与进展'],['compare','报道对照'],['all','有关联或说明']
  ];
  const types={affected:['更正','收窄'],errata:['更正','收窄'],debate:['质疑','修补'],checks:['核验'],progress:['加强','进展'],compare:['对照']};
  const actions={更正:'查看更正',收窄:'查看修订范围',质疑:'查看质疑',修补:'查看修补说明',核验:'查看核验记录',加强:'查看加强结果',进展:'查看后续',对照:'查看关联报道'};
  const slots={am:'早报',pm:'晚报',sp:'补漏专刊'};
  const revised=d=>d.state==='有更正'||d.state==='范围收窄';
  const tone=s=>/更正|收窄|范围修订/.test(s)?'errata':/质疑|修补/.test(s)?'debate':'follow';
  function setup(select){
    for(const [value,name] of choices)select.add(new Option(name,value));
  }
  function index(data,byId){
    if(!data.status||!data.updates)throw Error('未取得报道状态，请刷新页面。');
    for(const d of byId.values()){
      [d.state,d.evidence]=data.status[d.id];
      d.updates=[];
    }
    function attach(d,key,kind,note,direction){
      if(!d)return;
      const t=byId.get(key);
      d.updates.push({key,id:t?.id,title:t?.title,state:t?.state,kind,note,direction});
    }
    for(const [old,next,kind,note] of data.updates){
      attach(byId.get(old),next,kind,note,'newer');
      attach(byId.get(next),old,kind,note,old?'older':'notice');
    }
  }
  function matches(d,value){
    if(!value)return true;
    if(value==='all')return !!d.updates.length;
    return d.updates.some(u=>types[value].includes(u.kind)&&(value!=='affected'||u.direction==='newer'));
  }
  const dom=(tag,cls,text)=>{
    const e=document.createElement(tag);
    e.className='dg-'+cls;
    if(text)e.textContent=text;
    return e;
  };
  function badge(node,d){
    if(!d.state||d.state==='当期记录')return;
    const label=dom('span','flag dg-'+tone(d.state),d.state);
    node.prepend(label);
  }
  function when(key){
    if(!key)return '';
    const m=/^(\d{4}-\d\d-\d\d)-(am|pm|sp)(?:-(\d+))?$/.exec(key);
    if(!m)return '';
    return m[1]+' '+slots[m[2]]+(+m[3]?' · 第 '+m[3]+' 条':' · 未编号');
  }
  function heading(u,whole){
    const label=u.kind==='对照'?'报道对照':u.direction==='newer'?'后续'+u.kind:u.direction==='older'?u.kind+'所涉前报':u.kind+'说明';
    return whole?(u.pos?'第 '+u.pos+' 条':'整期')+' · '+label:label;
  }
  function ordered(report){
    // When multiple items point at the same article, keep every correction visible.
    const priority=u=>tone(u.kind)==='errata'?(u.direction==='newer'?0:1):u.direction==='newer'?2:u.direction==='notice'?3:4;
    const tie=u=>report.focus&&u.id===report.focus?-2:u.pos===0?-1:0;
    return report.updates.slice().sort((a,b)=>priority(a)-priority(b)||tie(a)-tie(b));
  }
  function summary(d){
    if(!d.updates?.length)return [];
    return ordered(d).map(u=>[heading(u,d.kind==='issue'),when(u.key),u.title,u.note].filter(Boolean).join('　'));
  }
  function math(node,value){
    if(root.DigestMath)root.DigestMath.append(node,value);
    else node.textContent=value;
  }
  function panel(d,go){
    const wrap=document.createDocumentFragment();
    const whole=d.kind==='issue';
    if(!d.updates?.length){
      if(!whole&&d.state){
        const text=[d.evidence,'暂无已登记的后续'].filter(Boolean).join(' · ');
        wrap.append(dom('div','quiet',text));
      }
      return wrap;
    }
    const rows=ordered(d);
    const box=dom('section','panel');
    box.setAttribute('aria-label','结论与更正');
    const groups=new Map();
    for(const u of rows){
      const k=JSON.stringify([u.direction,u.kind,u.note,whole?u.pos:0]);
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(u);
    }
    const more=dom('details','more');
    let hidden=0,seen=0;
    for(const group of groups.values()){
      const u=group[0], side=u.direction, single=groups.size===1&&!whole;
      const part=dom('div','entry dg-'+tone(u.kind));
      const header=dom('div','heading');
      const title=single?d.state:heading(u,whole);
      header.append(dom('strong','label',title));
      if(single&&d.evidence)header.append(dom('span','context','材料类型 · '+d.evidence));
      part.append(header);
      if(u.note){
        const note=dom('div','note');
        math(note,u.note);part.append(note);
      }
      for(const t of group){
        if(!t.key)continue;
        const isPublic=typeof t.id==='string';
        const dest=dom(t.id?(isPublic?'a':'button'):'div','destination');
        const text=side==='newer'?actions[u.kind]:'回看前报';
        if(t.id){
          if(isPublic)dest.href='#'+t.id;
          else dest.type='button';
          dest.onclick=e=>{
            if(isPublic&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;
            e.preventDefault();go(t.id);
          };
          dest.append(dom('span','action',text+' →'));
        }
        dest.append(dom('span','date',(t.id?'':side==='newer'?'说明见 ':'前报见 ')+when(t.key)));
        if(t.title){
          const linkTitle=dom('span','link-title');
          math(linkTitle,t.title);
          // Do not present another superseded report as the end of a chain.
          if(revised(t)&&side==='newer')badge(linkTitle,t);
          dest.append(linkTitle);
        }
        part.append(dest);
      }
      if(seen++<(whole?1:2)||tone(u.kind)==='errata'||(d.focus&&group.some(t=>t.id===d.focus)))box.append(part);
      else{hidden+=group.length;more.append(part)}
    }
    if(hidden){
      more.prepend(dom('summary','toggle','另有 '+hidden+' 项关联'));
      box.append(more);
    }
    wrap.append(box);
    if(revised(d)&&!whole)wrap.append(dom('div','original','原报道'));
    return wrap;
  }
  const api={setup,index,matches,revised,badge,panel,summary};
  if(typeof module!=='undefined')module.exports=api;
  else root.DigestUpdates=api;
})(globalThis);
