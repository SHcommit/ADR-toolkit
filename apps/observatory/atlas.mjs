import {drawDecisionMap} from './decision-map.mjs';
import {paginate} from './pager.mjs';
import {local,t} from './locale.mjs';
const colors=['#69b4ff','#35dbb3','#ffb454','#cc94ff','#ff789b','#77dae8'];
const day=86400000;
function dateValue(value){
  const str=String(value);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(str))return NaN;
  const time=Date.parse(str);
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===str?time:NaN;
}
export function summarize({records,edges},now=Date.now()){
  const declared=new Set(),topics=new Map(),ids=new Map(),folders=new Map();
  const items=records.map(record=>{
    const meta=record.metadata||{},status=record.status.toLowerCase();
    const date=dateValue(meta.date);
    const historical=['deprecated','superseded'].includes(status);
    const review=!historical&&status==='accepted'&&now-date>=365*day;
    const item={record,date,historical,review,links:new Set()};
    ids.set(record.id,ids.has(record.id)?null:item);
    const tags=(Array.isArray(meta.tags)?meta.tags:[]).filter(t=>typeof t==='string'&&t.trim()).map(t=>t.trim().toLowerCase());
    item.tags=new Set(tags);
    for(const tag of tags)declared.add(tag);
    const terms=new Set((tags.length?tags:(record.terms||[])).filter(t=>typeof t==='string'&&t.trim()).map(t=>t.trim().toLowerCase()));
    for(const term of terms){
      if(!topics.has(term))topics.set(term,[]);
      topics.get(term).push(item);
    }
    const parts=record.path.split(/[\\/]/);
    parts.pop();
    const folder=parts.join('/')||'.';
    if(!folders.has(folder))folders.set(folder,[]);
    folders.get(folder).push(item);
    return item;
  });
  for(const {source,target} of edges){
    const a=ids.get(source),b=ids.get(target);
    if(a&&b&&a!==b){a.links.add(b);b.links.add(a);}
  }
  items.sort((a,b)=>b.links.size-a.links.size||a.record.path.localeCompare(b.record.path));
  for(const tag of declared)topics.set(tag,topics.get(tag).filter(item=>item.tags.has(tag)));
  const shared=[...topics].filter(([tag,rows])=>declared.has(tag)||(rows.length>=2&&rows.length<=Math.max(2,records.length*.8)))
    .sort((a,b)=>Number(declared.has(b[0]))-Number(declared.has(a[0]))||b[1].length-a[1].length||a[0].localeCompare(b[0]));
  return {items,shared,folders};
}
function el(parent,tag,content,cls){
  const node=document.createElement(tag);
  if(content!==null)node.textContent=content;
  if(cls)node.className=cls;
  parent.append(node);
  return node;
}
function button(parent,label,action){
  const b=el(parent,'button',label);
  b.onclick=action;
  return b;
}
export function activityBins(events,end,mode){
  const d=new Date(end);
  const start=mode===2?Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-11,1):end-29*day;
  const bins=Array.from({length:[30,7,12][mode]},()=>new Set());
  for(const {date,item} of events){
    if(!Number.isFinite(date)||date<start||date>end)continue;
    const at=new Date(date);
    const i=mode===2?(at.getUTCMonth()-d.getUTCMonth()+11)%12:mode===1?(at.getUTCDay()+6)%7:(date-start)/day;
    bins[i].add(item);
  }
  return {bins,start};
}
function spark(card,bins,i){
  const max=Math.max(1,...bins);
  const points=bins.map((n,k)=>[k*264/(bins.length-1),44-38*n/max]);
  let line='M0 '+points[0][1];
  for(let k=1;k<points.length;k++){
    const [x,y]=points[k];
    line+=' C'+(x-132/(bins.length-1))+' '+points[k-1][1]+' '+(x-132/(bins.length-1))+' '+y+' '+x+' '+y;
  }
  card.insertAdjacentHTML('beforeend',`<svg viewBox="0 0 264 48" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="shade${i}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="1" stop-color="currentColor" stop-opacity=".02"/></linearGradient></defs><path d="${line}V48H0Z" fill="url(#shade${i})"/><path d="${line}" fill="none" stroke="currentColor" stroke-width="1.35" vector-effect="non-scaling-stroke"/></svg>`);
  card.title=local('Cumulative · ','누적 · ')+bins.join(' / ');
}
export function drawAtlas(host,data,open){
  host.dispose?.();
  host.replaceChildren();
  const {items,shared,folders}=summarize(data);
  const dated=items.map(item=>item.date).filter(Number.isFinite);
  const lo=Math.min(...dated),hi=Math.max(...dated);
  const cards=el(host,'div',null,'pulse-cards');
  const groups=[['Documents',items],['Accepted',items.filter(x=>x.record.status.toLowerCase()==='accepted')],
    ['Review · 365d+',items.filter(x=>x.review)],['Historical',items.filter(x=>x.historical)]];
  const dateLabel=t=>new Date(t).toISOString().slice(0,10);
  const legend=dated.length?dateLabel(lo)+' – '+dateLabel(hi)+' · '+dated.length+local(' dated','개 날짜 확인'):local('No decision dates','결정일 없음');
  el(host,'p',legend+local(' · Cumulative by decision date and current status. Totals include undated files.',' · 현재 상태별 결정일 누적 추이 · 총계는 날짜 없는 문서도 포함합니다.'),'atlas-note');
  const quick=el(host,'div',null,'topic-keys review-filters');
  const layout=el(host,'div',null,'atlas-layout');
  const map=el(layout,'section',null,'network');
  const top=el(map,'div',null,'map-top');
  el(top,'h2',t('Decision map'));
  const switches=el(top,'div',null,'switches');
  const caption=el(map,'p','');
  const canvas=el(map,'div',null,'constellation');
  const keys=el(map,'div',null,'topic-keys');
  const rail=el(layout,'section',null,'rank');
  const title=el(rail,'h2','');
  const hint=el(rail,'p','');
  const rankPages=el(rail,'div',null,'page-nav');
  const rows=el(rail,'div',null,'rank-list');
  function list(label,group,explanation){
    title.textContent=label+' · '+group.length;
    hint.textContent=t(explanation);
    rows.replaceChildren();
    function showPage(page){
      const offset=page*10;
      rows.replaceChildren();
      paginate(rankPages,group.length,10,page,showPage);
      for(const x of group.slice(offset,offset+10)){
        const b=button(rows,'',()=>open(x.record));
        el(b,'span',x.record.title);
        el(b,'small',x.record.status+' · '+x.links.size+local(' links · ','개 연결 · ')+(Number.isFinite(x.date)?dateLabel(x.date):local('Undated','날짜 없음')));
        if(x.review||x.historical)b.className=x.review?'aged':'history';
      }
      rows.scrollTop=0;
    }
    showPage(0);
    if(!group.length)el(rows,'p',t('No documents in this group.'));
    rows.scrollTop=0;
    if(host.isConnected&&rail.offsetWidth===layout.clientWidth&&document.activeElement?.closest('#atlas')&&!map.contains(document.activeElement))rail.scrollIntoView({block:'nearest'});
  }
  const ranked=()=>list(t('Most connected'),items,'Distinct directly linked documents · both directions');
  ranked();
  for(const [label,subset,help] of [
    ['Proposed',items.filter(x=>x.record.status.toLowerCase()==='proposed'),'Awaiting a decision.'],
    ['No date',items.filter(x=>!Number.isFinite(x.date)),'Check source metadata. Age is unknown.'],
    [local('Connected','연결됨'),items.filter(x=>x.links.size),'Ranked by distinct direct neighbors.'],
    ['Unlinked',items.filter(x=>!x.links.size),'No resolved direct links. This can be intentional.'],
    ['All documents',items,'Ranked by distinct direct neighbors.']
  ])button(quick,t(label)+' · '+subset.length,()=>list(t(label),subset,help));
  if(data.warnings.length){
    const warnings=el(host,'details',null,'folder-tree');
    el(warnings,'summary',t('Source warnings')+' · '+data.warnings.length);
    warnings.ontoggle=()=>{
      if(!warnings.open||warnings.children.length>1)return;
      for(const warning of data.warnings)el(warnings,'p',warning);
    };
  }
  groups.forEach(([label,group],i)=>{
    const b=button(cards,'',()=>list(t(label),group,i===2?'Accepted at least 365 days ago by recorded date. Verify current applicability.':i===3?'Superseded or deprecated. Check replacement links.':'Sorted by direct links.'));
    b.style.setProperty('--accent',colors[i]);
    b.addEventListener('click',()=>{
      for(const tile of cards.children)tile.setAttribute('aria-pressed',String(tile===b));
    });
    el(b,'span',t(label));
    el(b,'strong',group.length);

  });
  const today=new Date();
  const end=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
  const byPath=new Map(items.map(x=>[x.record.path.replaceAll('\\','/'),x]));
  const history=(data.gitDays||[]).flatMap(([date,paths])=>paths.map(path=>({date,item:byPath.get(path)}))).filter(e=>e.item);
  const decisions=items.filter(x=>Number.isFinite(x.date)).map(item=>({date:item.date,item}));
  const activity=el(host,'section',null,'activity');
  const controls=el(activity,'div',null,'map-top');
  const sources=el(controls,'div',null,'switches');
  const periods=el(controls,'div',null,'switches');
  const bars=el(activity,'div',null,'activity-bars');
  const note=el(activity,'small','');
  note.setAttribute('role','status');
  let git=history.some(e=>e.date>=end-29*day&&e.date<=end),mode=2;
  const sourceButtons=[local('Decision dates','결정일'),local('Git changes','Git 변경')].map((name,i)=>
    button(sources,name,()=>{git=!!i;renderActivity();}));
  sourceButtons[1].disabled=!data.gitDays;
  if(!data.gitDays)sourceButtons[1].title=local('Local Git history unavailable','로컬 Git 기록을 사용할 수 없습니다');
  const periodButtons=[local('30 days','30일'),local('Weekday','요일별'),local('12 months','12개월')].map((name,i)=>
    button(periods,name,()=>{mode=i;renderActivity();}));
  let firstChart=true;
  function renderActivity(){
    sourceButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(git))));
    periodButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
    const {bins,start}=activityBins(git?history:decisions,end,mode);
    const max=Math.max(1,...bins.map(bin=>bin.size));
    bars.replaceChildren();
    const unique=new Set();
    bins.forEach((bin,i)=>{
      for(const item of bin)unique.add(item);
      const date=new Date(start+i*day);
      const label=mode===1?local(['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],'월화수목금토일'[i]):
        mode===2?dateLabel(Date.UTC(today.getFullYear(),today.getMonth()-11+i,1)).slice(0,7):dateLabel(date);
      const b=button(bars,'',()=>{
        for(const bar of bars.children)bar.setAttribute('aria-pressed',String(bar===b));
        list(label,[...bin],git?local('Committed changes to indexed files','색인된 파일의 커밋 변경'):local('By decision date','결정일 기준'));
        rail.scrollIntoView({block:'nearest'});
      });
      b.title=label+' · '+bin.size+local(' documents','개 문서');
      b.setAttribute('aria-label',b.title);
      b.disabled=!bin.size;
      const fill=el(b,'i',null);
      fill.style.animationDelay=((firstChart?400:0)+Math.min(i*14,140))+'ms';
      fill.style.height=(bin.size?Math.max(4,bin.size/max*65):1)+'px';
      el(b,'small',mode===1?label:mode===2?label.slice(-2):i%7===0?label.slice(-2):'');
    });
    firstChart=false;
    const range=dateLabel(start)+' – '+dateLabel(end);
    const summary=git
      ? local(`Git commits changed ${unique.size} documents.`,`Git 커밋으로 문서 ${unique.size}개가 변경됐습니다.`)
      : local(`${unique.size} documents have a decision date in this period.`,`이 기간에 결정된 문서는 ${unique.size}개입니다.`);
    note.textContent=range+' · '+(unique.size?summary:git
      ? local('No committed changes to indexed documents.','이 기간에 커밋으로 변경된 문서가 없습니다.')
      : local('No decisions dated in this period.','이 기간에 기록된 결정이 없습니다.'));
    bars.hidden=!unique.size;
    if(!unique.size&&mode!==2){
      const expand=button(note,local('View 12 months','12개월 보기'),()=>{mode=2;renderActivity();periodButtons[2].focus();});
      expand.className='expand-range';
    }
    const step=mode===2?12:30;
    groups.forEach(([,group],i)=>{
      const b=cards.children[i];
      b.querySelector('svg,.trend-note')?.remove();
      b.removeAttribute('title');
      const dates=group.map(x=>x.date).filter(Number.isFinite).sort((a,b)=>a-b);
      let n=0;
      const bins=Array.from({length:step},(_,k)=>{
        const stop=mode===2?Math.min(end,Date.UTC(today.getFullYear(),today.getMonth()-10+k,0)):end-(29-k)*day;
        while(n<dates.length&&dates[n]<=stop)n++;
        return n;
      });
      const additions=bins.at(-1)-dates.filter(date=>date<start).length;
      if(additions)spark(b,[bins.at(-1)-additions,...bins],i);
      else el(b,'small',!group.length?local('No documents','해당 문서 없음'):
        !dates.length?local('No recorded dates','결정일 없음'):
        local('Latest · ','최근 결정 · ')+dateLabel(dates.at(-1)),'trend-note');
    });
  }
  renderActivity();
  quick.before(activity);
  const modules=new Map();
  for(const item of items){
    const name=item.record.module||item.record.folder||'.';
    if(!modules.has(name))modules.set(name,[]);
    modules.get(name).push(item);
  }
  const sections=[...modules].sort((a,b)=>b[1].length-a[1].length);
  host.dispose=drawDecisionMap({map,canvas,keys,caption,switches,sections,shared,items,colors,el,button,list,ranked,open});
  const tree=el(host,'details',null,'folder-tree');
  el(tree,'summary',t('Folders')+' · '+folders.size);
  const root={children:new Map(),entries:[],count:0};
  for(const [name,group] of folders){
    let cursor=root;
    if(name!=='.')for(const part of name.split('/')){
      if(!cursor.children.has(part))cursor.children.set(part,{children:new Map(),entries:[],count:0});
      cursor=cursor.children.get(part);
      cursor.count+=group.length;
    }
    cursor.entries=group;
  }
  function expand(node,parent){
    if(!parent.open||parent.children.length>1)return;
    const body=el(parent,'div',null,'branches');
    for(const [name,branch] of [...node.children].sort(([a],[b])=>a.localeCompare(b))){
      const section=el(body,'details',null);
      el(section,'summary',name+' · '+branch.count);
      section.ontoggle=()=>expand(branch,section);
    }
    let index=0;
    function next(){
      for(const entry of node.entries.slice(index,index+30)){
        button(body,entry.record.title,()=>open(entry.record)).title=entry.record.path;
      }
      index+=30;
      if(index<node.entries.length)button(body,t('Show more'),event=>{event.currentTarget.remove();next();});
    }
    next();
  }
  tree.ontoggle=()=>expand(root,tree);
}
