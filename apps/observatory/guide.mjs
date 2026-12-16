import {local,t} from './locale.mjs';
import bookmark from './mascot/bookmark.png';
import './guide.css';

const key='adr-guide-v1';
export function installGuide(context){
  const brand=document.querySelector('.brand');
  brand.innerHTML=`<img alt="" src="${bookmark}"><div><strong>ADR Toolkit</strong><small id="project-name"></small></div><button id="help" type="button" aria-haspopup="dialog">?</button>`;
  const help=brand.querySelector('button');
  const dialog=document.createElement('dialog');
  dialog.id='guide';
  dialog.setAttribute('aria-labelledby','guide-title');
  dialog.innerHTML=`<div class="guide-head"><img alt="" src="${bookmark}"><button id="guide-skip"></button></div>
    <section aria-live="polite"><h2 id="guide-title"></h2><p></p></section><button id="guide-restart" hidden></button>
    <div class="guide-actions"><button id="guide-back"></button><span></span><button id="guide-next"></button></div>`;
  document.body.append(dialog);
  const get=id=>dialog.querySelector('#guide-'+id);
  function sync(){
    const label=local('How to use ADR Toolkit','ADR Toolkit 사용법');
    help.title=label;
    help.setAttribute('aria-label',label);
    brand.querySelector('small').textContent=context().name||t('Decision workspace');
  }
  function start(first){
    const {home}=context();
    const steps=[
      [local('Open a project','프로젝트를 열어보세요'),
       local('Choose Open project and select your repository. We look for docs/decisions. For a custom location, choose Open exact folder. Your files stay on this device.',
       '프로젝트 열기에서 저장소를 고르면 docs/decisions를 찾습니다. 다른 경로를 쓰면 폴더 직접 열기로 지정하세요. 문서는 이 기기에서만 처리합니다.')],
      [local('Read the dashboard','홈에서 결정 흐름 살펴보기'),
       local('The four cards show current status. Choose Decision dates or Git changes to compare activity. Select a bar to list the documents for that period.',
       '상단 카드에서 현재 상태를 확인하세요. 결정일과 Git 변경을 전환해 활동을 비교하고, 막대를 누르면 해당 기간의 문서를 볼 수 있어요.')],
      [local('Find related decisions','의사결정 지도 읽기'),
       local('Topics groups documents by tags or shared words. Modules uses the owner or folder. Links shows explicit references. Pick a group to browse its members.',
       '주제는 태그나 공통 단어로, 모듈은 담당 영역이나 폴더로 묶습니다. 연결에서는 문서에 명시된 관계를 봅니다. 그룹을 눌러 문서를 찾아보세요.')],
      [local('Search your documents','필요한 문서 찾기'),
       local('Search by ADR number or a phrase. Filter by status and folder. A match takes you to the Markdown section or PDF page. Use the arrows above the list to change pages.',
       'ADR 번호나 본문을 검색하고 상태와 폴더로 좁혀보세요. 결과를 누르면 Markdown 단락이나 PDF 페이지가 열립니다. 목록 위 화살표로 페이지를 넘길 수 있어요.')],
      [local('Read and follow a decision','문서와 근거 확인하기'),
       local('Use the heading bar to jump between sections. Follow related decisions below the text. Markdown has an edit mode. PDFs are read-only. Use Home to return or ? to replay this guide.',
       '상단 목차로 단락을 이동하고 본문 아래에서 연결된 결정을 확인하세요. Markdown은 편집할 수 있고 PDF는 읽기 전용입니다. 홈으로 돌아가거나 ?로 안내를 다시 열 수 있어요.')]
    ];
    let i=first||!context().loaded?0:home?1:4;
    function draw(){
      const [title,copy]=steps[i];
      get('title').textContent=title;
      dialog.querySelector('p').textContent=copy;
      dialog.querySelector('span').textContent=(i+1)+' / '+steps.length;
      get('skip').textContent=first?local('Skip','건너뛰기'):t('Close');
      get('back').textContent=t('Previous');
      get('back').disabled=i===0;
      const last=i===steps.length-1;
      get('restart').hidden=first||!i;
      get('restart').textContent=local('Start from the beginning','처음부터 보기');
      get('restart').onclick=()=>{i=0;draw();get('next').focus();};
      get('next').textContent=last?(context().loaded?local('Done','완료'):t('Open project')):t('Next');
      get('next').onclick=()=>{
        if(!last){i++;draw();return;}
        dialog.close();
        if(!context().loaded)document.getElementById('open').click();
      };
      get('back').onclick=()=>{i--;draw();};
    }
    draw();
    dialog.showModal();
    get('next').focus();
  }
  get('skip').onclick=()=>dialog.close();
  dialog.onclose=()=>{localStorage.setItem(key,'seen');help.focus({preventScroll:true});};
  help.onclick=()=>start(false);
  sync();
  if(!localStorage.getItem(key))start(true);
  return sync;
}
