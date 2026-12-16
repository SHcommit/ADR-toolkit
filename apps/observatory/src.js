import {installGuide} from './guide.mjs';
import {paginate} from './pager.mjs';
import {attachMonitor} from './monitor.mjs';
import {prioritizeDecisions,filterRecords, directConnections} from './view-model.mjs';
import './style.css';
import './atlas.css';
import './reader.css';
import './polish.css';
import {installSettings,local,t} from './locale.mjs';
import {previewMarkdown,attachFiles} from './reader.mjs';
import {drawAtlas} from './atlas.mjs';
const app=document.querySelector('#app');
app.innerHTML=`<aside><div class="brand"><strong>ADR Toolkit</strong></div><h3 hidden class="workspace-name" id="workspace-name">Local workspace</h3><div class="workspace-meta" id="workspace-meta">Open your project’s ADR directory</div><details id="location" hidden><summary>Folder path</summary><p id="root"></p></details><button id="open">Open project</button><button id="exact">Open exact folder</button><button id="open-file">Open Markdown or PDF</button><input hidden id="local-file" type="file" accept=".md,.markdown,.pdf"><label>Search decisions<input id="search" type="search" placeholder="ID, title or text" maxlength="256"></label><label>Status<select id="status"><option>All statuses</option></select></label><label>Directory<select id="folder"><option>All directories</option></select></label><p id="search-state" role="status"></p><div class="page-nav" id="list-pages" hidden></div><div id="list"></div></aside><main><nav class="rail" aria-label="Workspace navigation"><button id="overview" hidden>Home</button><button id="resume" hidden>Document</button><div class="strip" id="sections" aria-label="Document sections"></div></nav><header><div><h1>Decision observatory</h1><p>Trace the choices shaping your architecture.</p></div><div class="workspace-tools"><span id="count">No workspace</span><span id="freshness" role="status"></span><button id="refresh" title="Refresh files" aria-label="Refresh files"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 4v6h-6M4 20v-6h6M4 9a8.5 8.5 0 0 1 16 1M20 15a8.5 8.5 0 0 1-16-1"/></svg>Refresh</button><button id="settings">Settings</button></div></header><section id="metrics" aria-label="Workspace summary"></section><section class="panel"><h2>Decision relationships</h2><p>Select a document to explore its direct relationships. Click a connection to continue.</p><div class="graph-tools"><button id="fit">Fit graph</button><button id="focus">Focus selection</button><span>Direct connections · 6 per page</span></div><div id="graph"></div><div id="relations" hidden></div></section><section class="panel"><h2>Review signals</h2><ul id="warnings"><li>Open a directory to inspect real documents.</li></ul></section><article class="panel" id="reader"><h2>Your decision context</h2><p>Markdown remains the source of truth. Files stay local. Saving and moving modify your selected workspace.</p></article></main>`;
let data={records:[],edges:[],warnings:[]},selected,dirty=false,listPage=0;
let searchResult=null,searchSequence=0,searchTimer,searchLoading=false,searchError="";
let readSequence=0,editRevision=0;
let workspaceLoading=false,recovery=null;
const $=id=>document.getElementById(id);
const text=(tag,value,parent)=>{const e=document.createElement(tag);e.textContent=value;parent.append(e);return e;};
const relationshipPanel=$('graph').closest('section'),reviewPanel=$('warnings').closest('section');
const main=document.querySelector('main');
const rail=main.querySelector('.rail');
rail.append(main.querySelector('.workspace-tools'));
main.insertBefore($('reader'),relationshipPanel);
const workspaceNotice=document.createElement('div');workspaceNotice.id='workspace-notice';workspaceNotice.hidden=true;main.insertBefore(workspaceNotice,$('reader'));
const monitor=attachMonitor(reviewPanel);
const atlas=document.createElement('section');
atlas.id='atlas';
atlas.hidden=true;
main.insertBefore(atlas,$('reader'));
let overview=false,drawnData,disposePreview;
const openFile=attachFiles($('local-file'));
$('open-file').onclick=()=>$('local-file').click();
function showOverview(value){
 overview=value;
 atlas.hidden=!value;
 app.classList.toggle('overview',value);
 $('resume').setAttribute('aria-pressed',String(!value));
 $('sections').hidden=value;
 if(!value)requestAnimationFrame(()=>main.dispatchEvent(new Event('scroll')));
 $('overview').setAttribute('aria-pressed',String(value));
 if(!value&&atlas.contains($('diagnostics'))){
  $('diagnostics').open=false;
  reviewPanel.after($('diagnostics'));
 }
 if(value&&drawnData===data)atlas.querySelector('.atlas-layout').after($('diagnostics'));
 if(value&&drawnData!==data){
  const diagnostics=$('diagnostics');
  reviewPanel.after(diagnostics);
  drawAtlas(atlas,data,record=>read(record));
  drawnData=data;
  const layout=atlas.querySelector('.atlas-layout');
  layout.after($('diagnostics'));
  $('diagnostics').open=true;
 }
}
function navigate(home){
 showOverview(home);
 $('diagnostics').open=home;
 main.scrollTop=0;
 if(innerWidth<=640)main.scrollIntoView({block:'start'});
}
$('overview').onclick=()=>navigate(true);
$('resume').onclick=()=>navigate(false);
$('exact').onclick=()=>load('exact');
let syncGuide;
const updateLanguage=installSettings(()=>{
 drawnData=null;
 for(const id of ['status','folder'])$(id).dispatchEvent(new Event('language'));
 if(overview)showOverview(true);
 if(data.root&&!recovery&&!pendingChange)indexed(false);
 render();
});
const freshness=$('freshness');
let watching=false,pendingChange=false;
let lastIndexed;
function indexed(update=true){
 if(update)lastIndexed=new Date();
 freshness.textContent=t(watching?'Watching':'Indexed')+' · '+lastIndexed.toLocaleTimeString();
}
function applyChange(){
 if(!pendingChange||workspaceLoading||recovery)return;
 if(dirty||$('reader').querySelector('[aria-expanded="true"]')){
  freshness.textContent=t('Files changed · refresh after editing');
  return;
 }
 pendingChange=false;
 load('refresh',true);
}
window.workspace?.onChange?.((root,active)=>{
 if(root!==data.root)return;
 watching=active;
 if(!active){freshness.textContent='Live updates paused · refresh manually';return;}
 pendingChange=true;
 applyChange();
});
function recover(detail){
 freshness.textContent='Index out of date';
 showWorkspaceNotice((recovery.committed==='save'?'Saved':'Moved')+' on disk · '+recovery.path+
   '. Search is paused. Retry indexing without changing the file.',true,detail);
 const retry=text('button',t('Retry indexing'),workspaceNotice);
 retry.onclick=()=>load('refresh');
 workspaceNotice.scrollIntoView({block:'nearest'});
 retry.focus();
}
function showWorkspaceNotice(message='',error=false,detail=''){
 workspaceNotice.replaceChildren();workspaceNotice.hidden=!message;workspaceNotice.setAttribute('role',error?'alert':'status');
 if(message)text('p',message,workspaceNotice);
 if(detail){const details=text('details','',workspaceNotice);text('summary',t('Technical details'),details);text('pre',detail,details);}
}
function renderWelcome(){
 disposePreview?.();disposePreview=null;
 const reader=$('reader');reader.replaceChildren();reader.classList.add('welcome');
 const empty=data.root&&!data.records.length;
 text('h2',t(!data.root?'Read the reasons behind your architecture':empty?'No Markdown documents found':'Choose a document to read'),reader);
 text('p',t(!data.root?'Open a folder containing ADRs, RFCs or Markdown notes. Search their text, read the evidence, and explore explicit connections.':empty?'Choose a folder containing Markdown or PDF files.':'Use the document list or search for an ID, a technical term, or words from the decision.'),reader);
 const action=text('button',t(data.root&&!empty?'Search documents':'Open documentation folder'),reader);action.id='welcome-action';action.disabled=workspaceLoading;
 action.onclick=()=>data.root&&!empty?$('search').focus():load('open');
 text('p',t('Documents stay on your computer. You can keep your existing Markdown format.'),reader).className='welcome-note';
}
async function read(r,hit,quiet=false){const ticket=++readSequence,revision=editRevision,workspaceRoot=data.root;if(dirty&&!confirm(t('Discard unsaved changes?')))return;try{const body=await window.workspace.read({root:workspaceRoot,path:r.path,contentHash:hit?.contentHash||r.contentHash});if(ticket!==readSequence||workspaceRoot!==data.root)return;if(editRevision!==revision&&dirty){alert('Edits changed while loading. Save or discard them before switching documents.');return;}r.body=body; }catch(e){
 if(ticket!==readSequence)return;
 if(!workspaceLoading&&!dirty&&/changed since indexing|ENOENT/.test(e.message)){
  await load('refresh',false,r.path);
 }else showWorkspaceNotice('Could not read the selected document. Refresh files and try again.',true,e.message);
 return;
 }
 if(!quiet){showOverview(false);$('diagnostics').open=false;showWorkspaceNotice();}
 app.classList.remove('editing');dirty=false;selected=r.path;$('reader').replaceChildren();text('h2',r.title,$('reader'));text('p',`${r.status} · ${r.path}`,$('reader'));
 if(['superseded','deprecated'].includes(r.status.toLowerCase())){text('p',local('Historical decision: check the current policy before applying this rationale.','과거 결정입니다. 적용하기 전에 현재 정책을 확인하세요.'),$('reader'));const matches=data.records.filter(record=>record.id&&record.id===r.metadata.superseded_by);
 if(matches.length>1)text('p',local('Multiple replacement documents share this ID. Check the source before applying this decision.','여러 후속 문서가 같은 ID를 사용합니다. 원문을 확인하세요.'),$('reader'));
 const replacement=matches.length===1?matches[0]:null;if(replacement){const follow=text('button',local('Read replacement · ','후속 결정 · ')+replacement.title,$('reader'));follow.onclick=()=>read(replacement);}}

 $('reader').classList.remove('welcome');
 if(r.kind==='pdf'){
  disposePreview?.();
  disposePreview=null;
  const page=hit?.page||1;
  const file=new File([r.body],r.title,{type:'application/pdf'});
  delete r.body;
  text('p',r.pages+local(' pages · Read only','페이지 · 읽기 전용'),$('reader'));
  const open=text('button',local('Open PDF · ','PDF 열기 · ')+page,$('reader'));
  open.onclick=()=>openFile(file,page);
  if(hit?.snippet)text('p',hit.snippet,$('reader'));
  if(r.imageOnly)text('p',local('No text layer. Search by filename.','텍스트가 없어 파일명으로만 검색할 수 있습니다.'),$('reader'));
  render(!quiet);
  if(!quiet){
   main.scrollTop=0;
   if(!workspaceLoading)open.onclick();
  }
  return;
 }
 const mode=text('button','Edit source',$('reader'));mode.setAttribute('aria-expanded','false');
 const related=text('button','Related decisions',$('reader'));related.className='reader-related';related.onclick=()=>relationshipPanel.scrollIntoView({block:'start'});
 const preview=text('div','',$('reader'));preview.className='document-reading';
 disposePreview?.();
 disposePreview=previewMarkdown(preview,r.body,r.title,$('sections'));
 const label=text('label','Markdown document',$('reader'));label.hidden=true;const editor=text('textarea',r.body,label);editor.id='editor';editor.oninput=()=>{dirty=true;editRevision++;};
 const actions=text('div','',$('reader'));actions.className='editor-actions';const save=text('button','Save document',actions);save.id='save';
 const destination=text('input','',actions);destination.id='destination';destination.value=r.path;destination.setAttribute('aria-label','Destination Markdown path');
 const move=text('button','Move document',actions);move.id='move';const message=text('p','Changes stay in your local workspace. Moving preserves ID relationships; path links require review.',$('reader'));message.setAttribute('role','status');
 async function mutate(method){
  if(workspaceLoading||recovery)return;
  if(method==='move'&&dirty){message.textContent=local('Save or discard edits before moving.','이동하기 전에 편집 내용을 저장하거나 취소하세요.');return;}
  workspaceLoading=true;
  readSequence++;
  render();
  const payload={root:data.root,path:r.path,expected:r.body,body:editor.value,destination:destination.value};
  try{
   if(method==='move'){
    const plan=await window.workspace.movePlan(payload);
    if(!plan.canMove)throw Error(plan.blockers.map(item=>item.path+(item.line?':'+item.line:'')+' — '+item.reason).join('; '));
    if(!confirm(local('Move preview · ','이동 미리보기 · ')+plan.source+' → '+plan.destination+local('\nNo blocking references found. Apply move?','\n차단된 참조가 없습니다. 이동할까요?')))return;
   }
   const result=await window.workspace[method](payload);
   dirty=false;
   selected=null;
   if(result.committed){
    recovery=result;
    clearTimeout(searchTimer);
    searchSequence++;
    recover(result.indexError);
    return;
   }
   data=result;
   data.records=prioritizeDecisions(data.records);
   indexed();
   updateFilters();
   requestSearch();
   const updated=data.records.find(x=>x.path===(method==='move'?payload.destination:r.path));
   if(updated)await read(updated);
  }catch(e){message.setAttribute('role','alert');message.textContent=e.message;}
  finally{workspaceLoading=false;render();applyChange();}
 }
 actions.hidden=true;
 const lifecycle=text('p','Raw source editing preserves the original document. ADR identity, status and replacement links are protected; use the CLI lifecycle workflow. Saving validates supported ADR metadata with the CLI core; prose and architecture still require review.',$('reader'));
 lifecycle.className='editor-policy';lifecycle.hidden=true;
 mode.onclick=()=>{const editing=label.hidden;label.hidden=actions.hidden=lifecycle.hidden=!editing;preview.hidden=editing;app.classList.toggle('editing',editing);mode.textContent=t(editing?'Read saved version':'Edit source');mode.setAttribute('aria-expanded',String(editing));if(editing)editor.focus();else applyChange();};
 save.onclick=()=>mutate('save');move.onclick=()=>mutate('move');render(!quiet);if(quiet)return;if(hit){const block=[...preview.querySelectorAll('section')].find(section=>Number(section.dataset.sourceLine)===hit.line);block?.classList.add('search-target');block?.scrollIntoView({block:'center'});}else if(innerWidth<=760)$('reader').scrollIntoView({block:'start'});else main.scrollTop=0;}
function updateFilters(){for(const [id,key,first]of [['status','status','All statuses'],['folder','folder','All directories']]){const previous=$(id).value;$(id).replaceChildren();for(const v of [first,...new Set(data.records.map(r=>r[key]))])text('option',v,$(id));if([...$(id).options].some(o=>o.value===previous))$(id).value=previous;}}
const listSize=10;
function render(selectionOnly=false){
 const locked=workspaceLoading||Boolean(recovery);
 for(const node of [$('reader'),$('list'),relationshipPanel,reviewPanel])node.inert=locked;
 $('exact').disabled=workspaceLoading;
 $('overview').hidden=!data.records.length||Boolean(recovery);
 $('overview').disabled=locked;
 $('resume').hidden=!selected||Boolean(recovery);
 $('resume').disabled=locked;
 $('location').hidden=!data.root;
 $('location').querySelector('summary').textContent=t('Folder')+' · '+(data.root?.split(/[\\/]/).pop()||'');
 $('resume').setAttribute('aria-pressed',String(!overview));
 atlas.inert=locked;
 if(recovery)showOverview(false);
 $('reader').hidden=Boolean(recovery);
 $('list').hidden=Boolean(recovery);

 $('metrics').hidden=!data.root||Boolean(recovery);relationshipPanel.hidden=!data.root||Boolean(recovery);reviewPanel.hidden=!data.warnings.length||Boolean(recovery);
 $('open').disabled=workspaceLoading;$('refresh').disabled=workspaceLoading||!data.root;$('search').disabled=locked||!data.root;
 for(const id of ['status','folder'])$(id).disabled=locked||!data.root;
 if(!selected)renderWelcome();
 if(data.root){
  $('workspace-meta').textContent=local(data.records.length+' documents · local files','로컬 문서 '+data.records.length+'개');
  main.querySelector('header p').textContent=t('Decision observatory')+' · '+data.root.split(/[\\/]/).pop();
 }
 if(!selectionOnly){
 const searching=Boolean($('search').value.trim());
 const rows=searching?(searchResult?.results||[]).map(hit=>data.records.find(record=>record.path===hit.path)).filter(Boolean):filterRecords(data.records,{status:$('status').value,folder:$('folder').value});
 const total=searching?(searchResult?.total||0):rows.length;
 listPage=Math.min(listPage,Math.max(0,Math.ceil(total/listSize)-1));
 $('search-state').textContent=recovery?local('Refresh to resume search','새로고침 후 검색을 재개합니다'):searchError|| (searchLoading?t('Searching document sections…'):searching?total+local(total===1?' match':' matches','개 일치'):t('Search titles and document text'));
 $('search-state').setAttribute('role',searchError?'alert':'status');
 $('list').replaceChildren();const pageRows=searching?rows:rows.slice(listPage*listSize,(listPage+1)*listSize);
 if(searchError){const retry=text('button',t('Retry search'),$('list'));retry.onclick=()=>requestSearch();}
 else if(searching&&!searchLoading&&!total){text('p',t('No matching documents. Terms may be in different sections. Refresh after external edits.'),$('list'));
 const terms=queryTerms();
 if(terms.length>1){
  const single=text('button',t('Search first term only'),$('list'));
  single.onclick=()=>{$('search').value=terms[0];requestSearch();};
 }
 const reset=text('button',t('Reset filters'),$('list'));
 reset.onclick=()=>{for(const id of ['folder','status']){$(id).selectedIndex=0;$(id).dispatchEvent(new Event('input'));}};
 const clear=text('button',t('Clear search'),$('list'));clear.onclick=()=>{$('search').value='';requestSearch();$('search').focus();};}
 for(const r of pageRows){const hit=searching?searchResult.results.find(result=>result.path===r.path):null;const b=text('button',r.title,$('list'));b.dataset.path=r.path;b.onclick=()=>read(r,hit);text('small',r.status+' · '+r.path,b);if(hit){text('small',hit.page?'PDF · '+hit.heading:hit.heading+' · line '+hit.matchLine+' · '+hit.reason,b);const snippet=text('span',hit.snippet,b);snippet.className='search-snippet';}}
 paginate($('list-pages'),total,listSize,listPage,page=>{
   listPage=page;
   const aside=document.querySelector('aside');
   const offset=$('list-pages').getBoundingClientRect().bottom-$('list').getBoundingClientRect().top;
   if(offset>0)aside.scrollTop=Math.max(0,aside.scrollTop-offset);
   if(searching)requestSearch(false);else render();
 });
 $('count').textContent=data.root?total+' / '+data.records.length+local(' documents','개'):t('No workspace');
 }
 $('list-pages').inert=locked||searchLoading;
 for(const row of $('list').querySelectorAll('button[data-path]')){
   const current=row.dataset.path===selected;
   row.classList.toggle('selected',current);
   if(current)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');
 }
 $('metrics').replaceChildren();for(const [label,value] of [['Documents',data.records.length],['Explicit links',data.edges.length],['Proposed',data.records.filter(r=>r.status.toLowerCase()==='proposed').length],['Review signals',data.warnings.length]]){const el=text('div','',$('metrics'));text('strong',value,el);text('span',t(label),el);}
 $('warnings').replaceChildren();for(const w of data.warnings.length?data.warnings:[data.root?'No duplicate IDs or missing relationship targets detected.':'Open a directory to inspect document relationships.'])text('li',w,$('warnings'));
 updateLanguage();
 syncGuide?.();
 $('graph').replaceChildren();$('relations').replaceChildren();
 const current=data.records.find(r=>r.path===selected);
 $('fit').hidden=true;$('focus').hidden=true;
 if(!current){renderModules();return;}
 const counts=new Map();data.records.forEach(r=>counts.set(r.id,(counts.get(r.id)||0)+1));
 if(counts.get(current.id)!==1){text('p','Duplicate ID: resolve this identity before exploring connections.',$('graph'));return;}
 const direct=directConnections(data.records,data.edges,current.id);
 let connections=direct;
 if(!connections.length){text('p',t('No linked decisions yet. Connections appear when they are explicitly recorded in document metadata.'),$('graph'));return;}
 const center=text('div','',$('graph'));
 center.className='focus-document graph-center';
 text('small',current.id+' · '+local(connections.length+' direct connections','직접 연결 '+connections.length+'개'),center);
 text('h3',current.title,center);
 const controls=text('div','',$('graph'));controls.className='connection-pager';
 const mode=text('button',t('Show relation table'),controls);
 const list=text('div','',$('graph'));list.className='connection-list';
 let page=0;
 mode.onclick=()=>{
  const lines=list.classList.toggle('connection-list');
  list.classList.toggle('relation-list',!lines);
  mode.textContent=t(lines?'Show relation table':'Show connection lines');
 };
 const reason=text('span','',controls);
 const modules=new Set(direct.map(({record})=>record.module||record.folder||'.'));
 if(modules.size>1){
  const filter=text('select','',controls);
  filter.setAttribute('aria-label','Filter connections by module');
  text('option',t('All modules'),filter).value='';
  for(const name of [...modules].sort())text('option',name,filter).value=name;
  filter.onchange=()=>{
   connections=direct.filter(({record})=>!filter.value||(record.module||record.folder||'.')===filter.value);
   page=0;
   reason.textContent=connections.length+' of '+direct.length+' connections';
   show();
  };
 }
 const pager=text('div','',$('graph'));pager.className='connection-pager';
 function show(){list.replaceChildren();pager.replaceChildren();for(const {record,labels}of connections.slice(page*6,page*6+6)){const row=text('button','',list);row.className='connection-row';const relation=text('span',[...labels].map(label=>label.replace('pdf_link',local('PDF link','PDF 링크')).replace('mentions',local('cites ADR','ADR 인용')).replace('superseded_by',local('replaced by','후속 결정')).replace('supersedes',local('replaces','이전 결정')).replace('related',local('related','관련'))).join(' · '),row);relation.className='connection-type';const content=text('span','',row);text('strong',record.title,content);text('small',`${record.id} · ${record.status}`,content);row.onclick=()=>{
  const mention=record.kind==='pdf'&&data.edges.find(e=>e.type==='mentions'&&e.source===record.id&&e.target===current.id);
  read(record,mention?{page:mention.page}:null);
 };}
 if(!connections.length)text('p','No explicit direct relationships are recorded for this document.',list);
 if(connections.length>6){const prev=text('button',t('Previous'),pager);prev.disabled=page===0;prev.onclick=()=>{page--;show();};text('span',`${page*6+1}–${Math.min((page+1)*6,connections.length)} of ${connections.length}`,pager);const next=text('button',t('Next connections'),pager);next.disabled=(page+1)*6>=connections.length;next.onclick=()=>{page++;show();};}}
 show();

}
async function load(method,automatic=false,preferredPath=null){
 if(workspaceLoading||dirty&&!confirm(t('Discard unsaved changes?')))return;
 workspaceLoading=true;
 const scroll=main.scrollTop;
 const sidebar=document.querySelector('aside');
 const sideScroll=sidebar.scrollTop;
 if(method==='refresh')pendingChange=false;
 readSequence++;
 if(automatic)freshness.textContent='Updating…';
 else showWorkspaceNotice(method==='refresh'?t('Updating the search index…'):t('Opening documents…'));
 render();
 try{
  if(!window.workspace)throw Error('Desktop bridge unavailable. Run npm run build and npm start to open local documents.');
  const result=await window.workspace[method]();
  if(!result){
   if(recovery)recover(recovery.indexError);
   else showWorkspaceNotice();
   return;
  }
  const target=method==='refresh'?(preferredPath||recovery?.path||selected):null;
  recovery=null;
  showWorkspaceNotice();
  data=result;
  data.records=prioritizeDecisions(data.records);
  const dashboard=method==='refresh'?overview&&!preferredPath:data.records.length>1;
  showOverview(false);
  if(method!=='refresh'){
   watching=Boolean(result.watching);
   pendingChange=false;
   $('diagnostics').open=false;
   sidebar.scrollTop=0;
   main.scrollTop=0;
  }
  selected=null;
  dirty=false;
  indexed();
  $('root').textContent=data.root;
  $('root').title=data.root;
  const parts=data.root.split(/[\\/]/).filter(Boolean);
  if(method!=='refresh')$('workspace-name').textContent=parts.at(-1)==='decisions'&&parts.at(-2)==='docs'?(parts.at(-3)||parts.at(-1)):result.project||parts.at(-1);
  main.querySelector('h1').textContent=$('workspace-name').textContent;
  main.querySelector('header p').textContent=t('Decision observatory')+' · '+parts.at(-1);
  $('workspace-meta').textContent=data.records.length+' documents · local files';
  if(method!=='refresh'){
   $('search').value='';
   $('status').selectedIndex=$('folder').selectedIndex=0;
  }
  updateFilters();
  requestSearch();
  const record=data.records.find(item=>item.path===target)||data.records.find(item=>item.kind!=='pdf')||data.records[0];
  if(record)await read(record,null,automatic);
  showOverview(dashboard&&data.records.length>0);
  if(overview&&method!=='refresh'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const stages=[main.querySelector('header'),...atlas.querySelectorAll('.pulse-cards button,.atlas-note,.activity,.review-filters,.atlas-layout>section')];
    stages.forEach((node,i)=>node.animate([{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],
      {duration:340,delay:i*45,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'}));
  }
  if(overview&&!automatic)main.scrollTop=0;
  if(automatic){main.scrollTop=scroll;sidebar.scrollTop=sideScroll;}
 }catch(e){
  if(method==='refresh')freshness.textContent='Refresh failed · previous index';
  if(recovery)recover(e.message);
  else if(method==='refresh')showWorkspaceNotice('Refresh failed. Check the folder and retry Refresh files before relying on results.',true,e.message);
  else showWorkspaceNotice('Check the configured ADR path or select Open exact folder to scan all Markdown, then try again.',true,e.message);
 }finally{workspaceLoading=false;render();applyChange();}
}
$('open').onclick=()=>load('open');$('refresh').onclick=()=>load('refresh');for(const id of ['search','status','folder'])$(id).addEventListener('input',()=>requestSearch());render();

window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});

// Native selects retain filter values while app popovers keep menu density consistent.
for(const id of ['status','folder']){
 const select=$(id);const shell=document.createElement('div');shell.className='filter';select.after(shell);
 const trigger=document.createElement('button');trigger.className='filter-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-label',t(id==='status'?'Filter by status':'Filter by directory'));
 const menu=document.createElement('div');menu.className='filter-menu';menu.hidden=true;menu.setAttribute('role','listbox');shell.append(trigger,menu);
 function sync(){trigger.setAttribute('aria-label',t(id==='status'?'Filter by status':'Filter by directory'));trigger.disabled=select.disabled;trigger.replaceChildren();text('span',select.selectedIndex===0?t(select.value):select.value,trigger);trigger.insertAdjacentHTML('beforeend','<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>');menu.replaceChildren();for(const option of select.options){const b=text('button',option.index===0?t(option.textContent):option.textContent,menu);b.setAttribute('role','option');b.setAttribute('aria-selected',String(option.selected));b.onclick=()=>{select.value=option.value;menu.hidden=true;trigger.setAttribute('aria-expanded','false');select.dispatchEvent(new Event('input'));sync();trigger.focus();};}}
 trigger.onclick=()=>{menu.hidden=!menu.hidden;trigger.setAttribute('aria-expanded',String(!menu.hidden));if(!menu.hidden)menu.querySelector('button')?.focus();};
 shell.onkeydown=e=>{if(e.key==='Escape'){menu.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.focus();}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const buttons=[...menu.querySelectorAll('button')];const i=buttons.indexOf(document.activeElement);buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();}};
 document.addEventListener('click',e=>{if(!shell.contains(e.target)){menu.hidden=true;trigger.setAttribute('aria-expanded','false');}});new MutationObserver(sync).observe(select,{childList:true,attributes:true,attributeFilter:['disabled']});select.addEventListener('input',sync);select.addEventListener('language',sync);sync();
}

function renderModules(){
 const modules=new Map();for(const r of data.records){const name=r.module||r.folder||'.';if(!modules.has(name))modules.set(name,[]);modules.get(name).push(r);}
 if(!modules.size){text('p','Open an ADR directory to see its modules.',$('graph'));return;}
 text('h3','Module overview',$('graph'));text('p',`${modules.size} modules · grouped by explicit module metadata or directory`,$('graph'));
 const grid=text('div','',$('graph'));grid.className='module-grid';let page=0;const names=[...modules.keys()].sort();const footer=text('div','',$('graph'));footer.className='connection-pager';
 function draw(){grid.replaceChildren();footer.replaceChildren();for(const name of names.slice(page*12,page*12+12)){const b=text('button','',grid);text('strong',name==='.'?'Workspace root':name,b);text('small',`${modules.get(name).length} documents`,b);b.onclick=()=>{listPage=0;$('search').value='';$('status').value='All statuses';const records=modules.get(name);$('graph').replaceChildren();text('h3',name==='.'?'Workspace root':name,$('graph'));text('p',`${records.length} documents · select one to explore direct connections`,$('graph'));let offset=0;const holder=text('div','',$('graph'));const pager=text('div','',$('graph'));function show(){holder.replaceChildren();pager.replaceChildren();for(const r of records.slice(offset,offset+12)){const row=text('button',r.title,holder);row.className='module-document';row.onclick=()=>read(r);}if(records.length>12){const prev=text('button',t('Previous'),pager);prev.disabled=offset===0;prev.onclick=()=>{offset-=12;show();};text('span',`${offset+1}–${Math.min(offset+12,records.length)} / ${records.length}`,pager);const next=text('button',t('Next'),pager);next.disabled=offset+12>=records.length;next.onclick=()=>{offset+=12;show();};}}show();};}
 if(names.length>12){const prev=text('button','Previous modules',footer);prev.disabled=page===0;prev.onclick=()=>{page--;draw();};text('span',`${page*12+1}–${Math.min(page*12+12,names.length)} / ${names.length}`,footer);const next=text('button','Next modules',footer);next.disabled=(page+1)*12>=names.length;next.onclick=()=>{page++;draw();};}}
 draw();
}

function queryTerms(){return $('search').value.trim().split(/\s+/);}
function requestSearch(resetPage=true){
 if(recovery)return;
 const start=performance.now();
 clearTimeout(searchTimer);const sequence=++searchSequence;
 if(resetPage)listPage=0;
 const query=$('search').value.trim();searchError='';
 if(!query||!data.root){searchResult=null;searchLoading=false;render();return;}
 const page=listPage;
 if(resetPage)searchResult=null;searchLoading=true;render();listPage=page;
 searchTimer=setTimeout(async()=>{
  try{const result=await window.workspace.search({root:data.root,query,status:$('status').value==='All statuses'?undefined:$('status').value,folder:$('folder').value==='All directories'?undefined:$('folder').value,offset:page*listSize,limit:listSize});if(sequence!==searchSequence){monitor.discard();return;}searchResult=result;listPage=page;}
  catch(error){if(sequence!==searchSequence){monitor.discard();return;}searchError=error.message;}
  if(sequence===searchSequence){searchLoading=false;render();if(!searchError)monitor.rendered(start);}
 },180);
}

syncGuide=installGuide(()=>({loaded:!!data.root,home:overview,name:data.root?$('workspace-name').textContent:''}));
if(window.workspace?.initial)load('initial');
