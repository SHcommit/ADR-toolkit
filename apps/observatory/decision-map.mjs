import {local,t} from './locale.mjs';

export function clusterEdges(groups,modules){
  const edges=[];
  const sets=groups.map(([,items])=>new Set(items));
  groups.forEach(([,items],i)=>{
    for(let j=i+1;j<groups.length;j++){
      let count=0;
      for(const item of items){
        if(modules){
          for(const other of item.links)if(sets[j].has(other))count++;
        }else if(sets[j].has(item))count++;
      }
      if(count)edges.push({i,j,count});
    }
  });
  return edges.sort((a,b)=>b.count-a.count);
}

export function drawDecisionMap({map,canvas,keys,caption,switches,sections,shared,items,colors,el,button,list,ranked,open}){
  const topics=shared.filter(([,rows])=>rows.length>1);
  const singles=shared.filter(([,rows])=>rows.length===1);
  const directory=el(map,'div',null,'map-directory');
  const summary=el(map,'p','');
  const linked=items.filter(x=>x.links.size);
  const pdf=linked.filter(x=>x.record.kind==='pdf');
  const modes=['Topics','Links','Modules',...(pdf.length?['PDF']:[])];
  let mode=sections.length>1&&(items.length>60||!topics.length)?'Modules':topics.length?'Topics':linked.length?'Links':singles.length?'Topics':'Modules';
  let selected=null;
  const groupName=name=>name==='.'?local('Workspace root','최상위 폴더'):name;
  const narrow=()=>canvas.clientWidth<510;
  let origin;
  function back(){
    const group=selected;
    selected=null;
    draw();
    ranked();
    const target=origin?.isConnected?origin:
      [...map.querySelectorAll('.hub,.topic-keys button')].find(b=>b.group===group);
    (target||switches.querySelector('[aria-pressed=true]')).focus({preventScroll:true});
  }
  map.onkeydown=e=>{
    if(e.key==='Escape'&&selected&&!selected[2]&&!e.target.matches('input')){
      e.preventDefault();
      back();
    }
  };
  function choose(group){
    if(!selected)origin=document.activeElement;
    selected=group;
    draw();
    caption.querySelector('button')?.focus({preventScroll:true});
    list(groupName(group[0]),group[1],mode==='Topics'?local('Documents sharing this topic','같은 주제의 문서'):mode==='Modules'?local('Documents in this module','모듈에 포함된 문서'):local('Direct connections only','직접 연결된 문서'));
  }
  function browse(label,groups,action){
    if(!groups.length)return;
    const details=el(directory,'details',null);
    el(details,'summary',label+' · '+groups.length);
    const input=el(details,'input',null);
    input.type='search';
    input.placeholder=local('Filter by name','이름으로 찾기');
    input.setAttribute('aria-label',label);
    const results=el(details,'div',null,'topic-keys');
    function filter(){
      const query=input.value.trim().toLowerCase();
      const matches=groups.filter(([name])=>groupName(name).toLowerCase().includes(query));
      results.replaceChildren();
      if(!matches.length)el(results,'small',local('No matches','일치하는 항목 없음'));
      let offset=0;
      function more(){
        for(const group of matches.slice(offset,offset+24)){
          const b=button(results,groupName(group[0])+' · '+group[1].length,()=>action(group));
          if(group[2])b.title=group[2].record.path;
        }
        offset+=24;
        if(matches.length>offset)button(results,t('Show more'),e=>{e.currentTarget.remove();more();});
      }
      more();
    }
    input.oninput=filter;
    details.ontoggle=()=>{if(details.open&&!results.children.length)filter();};
  }
  function change(next){
    mode=next;
    selected=null;
    directory.replaceChildren();
    if(mode==='Topics'){
      browse(local('All shared topics','공유 주제 전체'),topics,choose);
      browse(local('Single-document tags','문서 한 건에만 쓰인 태그'),singles,group=>open(group[1][0].record));
    }else if(mode==='Modules')browse(local('All modules','모든 모듈'),sections,choose);
    else{
      const candidates=mode==='PDF'?pdf:linked;
      const groups=candidates.map(item=>[item.record.title,[...item.links],item]);
      browse(local('Choose a document','중심 문서 선택'),groups,choose);
      if(groups.length){choose(groups[0]);return;}
    }
    draw();
    ranked();
  }
  function draw(){
    caption.classList.remove("map-trail");
    canvas.replaceChildren();
    keys.replaceChildren();
    for(const b of switches.children)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    const modules=mode==='Modules';
    const all=modules?sections:topics;
    const compact=narrow();
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 100 100');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    canvas.append(svg);
    canvas.classList.remove('empty-map','group-grid');
    const place=(b,[x,y],color)=>{
      b.style.left=x+'%';b.style.top=y+'%';b.style.setProperty('--accent',color);
    };
    function connect(a,b,color){
      const opposite=Math.abs(a[0]+b[0]-100)<1 && Math.abs(a[1]+b[1]-100)<1 && !selected;
      const line=document.createElementNS(ns,opposite?'path':'line');
      if(opposite){
        const x=50+(a[1]-b[1])*.49,y=50+(b[0]-a[0])*.49;
        line.setAttribute('d',`M${a.join(' ')} Q${x} ${y} ${b.join(' ')}`);
        line.setAttribute('fill','none');
      }
      for(const [k,v] of Object.entries({x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,'stroke-width':0.85,'vector-effect':'non-scaling-stroke'}))line.setAttribute(k,v);
      svg.append(line);
      return line;
    }
    function orbit(i,n){
      const angle=2*Math.PI*i/n-Math.PI/2;
      return [50+33*Math.cos(angle),50+38*Math.sin(angle)];
    }
    if(selected){
      const [name,members,center]=selected;
      const visible=members.slice(0,compact?6:10);
      caption.textContent=groupName(name)+' · '+members.length;
      if(!center){
        const current=caption.textContent;
        caption.replaceChildren();
        caption.classList.add('map-trail');
        const label=modules?local('All modules','전체 모듈'):local('All topics','전체 주제');
        const parent=button(caption,label,back);
        parent.title=label+' (Esc)';
        parent.setAttribute('aria-keyshortcuts','Escape');
        el(caption,'span','›').setAttribute('aria-hidden','true');
        el(caption,'strong',current);
      }
      const hub=button(canvas,center?.record.id||groupName(name),()=>center?open(center.record):choose(selected));
      hub.title=name;hub.className='hub';
      place(hub,[50,50],colors[0]);
      visible.forEach((item,i)=>{
        const xy=orbit(i,visible.length);
        connect([50,50],xy,colors[0]);
        const dot=button(canvas,'',()=>open(item.record));
        dot.className='star';dot.title=item.record.title;
        dot.setAttribute('aria-label',dot.title);
        dot.style.setProperty('--size','11px');
        place(dot,xy,colors[0]);
      });
      summary.textContent=(center?local('Lines represent direct references. ','선은 직접 참조입니다. '):local('Lines indicate membership. ','선은 그룹에 속한 문서를 표시합니다. '))+local(`Showing ${visible.length} of ${members.length}. Select a dot to read the document.`,`${members.length}개 중 ${visible.length}개 표시 · 점을 눌러 문서를 여세요.`);
      return;
    }
    if(mode==='Links'||!all.length){
      canvas.classList.add('empty-map');
      caption.textContent=mode==='Links'?t('No explicit relationships yet.'):local('No shared topics yet.','아직 여러 문서가 공유하는 주제가 없습니다.');
      summary.textContent='';
      return;
    }
    const groups=all.slice(0,compact?4:7);
    const edges=clusterEdges(groups,modules);
    if(!edges.length){
      canvas.classList.add('group-grid');
      caption.textContent=modules?local('Explore documents by module or folder.','모듈 또는 폴더별로 문서를 살펴보세요.'):local('These topics have no documents in common.','표시된 주제 사이에 공통 문서가 없습니다.');
      groups.forEach((group,i)=>{
        const b=button(canvas,groupName(group[0])+' · '+group[1].length,()=>choose(group));
        b.group=group;
        b.className='hub';
        b.style.setProperty('--accent',colors[i%colors.length]);
      });
      summary.textContent=local(`Showing ${groups.length} of ${all.length} groups.`,`전체 ${all.length}개 그룹 중 ${groups.length}개 표시`);
      return;
    }
    // Place the strongest hub centrally and keep related groups adjacent on the rim.
    const score=groups.map((_,i)=>edges.reduce((sum,e)=>sum+(e.i===i||e.j===i?e.count:0),0));
    const order=[score.indexOf(Math.max(...score))];
    for(const {i,j} of edges)for(const n of [i,j])if(!order.includes(n))order.push(n);
    groups.forEach((_,i)=>{if(!order.includes(i))order.push(i);});
    const coords=groups.map((_,i)=>{
      const index=order.indexOf(i);
      if(groups.length===2)return [index?73:27,50];
      if(compact)return [[50,50],[50,12],[21,85],[79,85]][index];
      return index===0?[50,50]:orbit(index-1,groups.length-1);
    });
    const lines=edges.slice(0,groups.length+1).map(e=>({...e,line:connect(coords[e.i],coords[e.j],colors[e.i%colors.length])}));
    caption.textContent=modules?local('Lines show direct links across modules.','선은 모듈 간 직접 연결을 나타냅니다.'):local('Lines show shared documents, not dependencies.','선은 공통 문서를 뜻합니다. 의존 관계를 의미하지 않습니다.');
    groups.forEach((group,i)=>{
      const [name,members]=group;
      const label=groupName(name)+' · '+members.length;
      const hub=button(canvas,label,()=>choose(group));
      hub.group=group;
      hub.className='hub';hub.title=label;
      const color=colors[i%colors.length];
      place(hub,coords[i],color);
      const chip=button(keys,label,()=>choose(group));
      chip.style.setProperty('--accent',color);
      if(!modules&&members[0].tags.has(name))chip.dataset.declared='true';
      for(const control of [hub,chip]){
        control.onpointerenter=control.onfocus=()=>{
          svg.classList.add('highlight');
          for(const edge of lines)edge.line.classList.toggle('lit',edge.i===i||edge.j===i);
        };
        control.onpointerleave=control.onblur=()=>svg.classList.remove('highlight');
      }
    });
    summary.textContent=local(`Showing ${groups.length} of ${all.length} groups and ${lines.length} strongest connections. Select a group to explore.`,`전체 ${all.length}개 그룹 중 ${groups.length}개와 주요 연결 ${lines.length}개 표시 · 그룹을 선택해 자세히 보세요.`);
  }
  for(const name of modes)button(switches,name==='Modules'?local('Modules','모듈'):t(name),()=>change(name)).dataset.mode=name;
  change(mode);
  let small=narrow();
  const observer=new ResizeObserver(()=>{
    if(canvas.clientWidth&&small!==narrow()){small=narrow();draw();}
  });
  observer.observe(canvas);
  return ()=>{observer.disconnect();map.onkeydown=null;};
}
