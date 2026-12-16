// Only translate application labels. Document content, file names and tags are opaque.
const ko={
 'Choose a folder containing Markdown or PDF files.':'Markdown 또는 PDF 파일이 있는 폴더를 선택하세요.',
 'Use the document list or search for an ID, a technical term, or words from the decision.':'목록에서 문서를 선택하거나 ID, 기술 용어, 본문을 검색하세요.',
 'Settings':'설정','Language':'언어','Close':'닫기','Decision workspace':'의사결정 작업 공간','Local workspace':'로컬 작업 공간',
 'Open your project’s ADR directory':'프로젝트의 ADR 폴더를 열어주세요','Open project':'프로젝트 열기','Open exact folder':'폴더 직접 열기','Open Markdown or PDF':'Markdown · PDF 열기',
 'Search decisions':'문서 검색','ID, title or text':'ID, 제목 또는 본문','Status':'상태','Directory':'폴더','All statuses':'전체 상태','All directories':'전체 폴더',
 'Filter by status':'상태 필터','Filter by directory':'폴더 필터','Refresh files':'파일 새로고침','Refresh':'새로고침','Home':'홈','Document':'문서','Folder':'폴더','No workspace':'폴더 미선택',
 'Decision observatory':'의사결정 대시보드','Trace the choices shaping your architecture.':'설계의 근거와 결정 사이의 연결을 확인하세요.',
 'Decision relationships':'문서 간 연결','Select a document to explore its direct relationships. Click a connection to continue.':'연결을 선택하면 해당 문서가 열립니다.',
 'Read the reasons behind your architecture':'설계의 근거를 찾아보세요','Open documentation folder':'문서 폴더 열기',
 'Open a folder containing ADRs, RFCs or Markdown notes. Search their text, read the evidence, and explore explicit connections.':'ADR, RFC, Markdown, PDF가 있는 폴더를 열어 근거와 연결을 탐색하세요.',
 'Documents stay on your computer. You can keep your existing Markdown format.':'문서는 이 컴퓨터에 저장되며 기존 Markdown 형식을 유지합니다.',
 'Choose a document to read':'읽을 문서를 선택하세요','No Markdown documents found':'Markdown 또는 PDF가 없습니다','Search documents':'문서 검색',
 'Search titles and document text':'제목과 본문을 검색합니다','Searching document sections…':'문서 검색 중…','Opening documents…':'문서를 여는 중…',
 'No matching documents. Terms may be in different sections. Refresh after external edits.':'일치하는 문서가 없습니다. 검색어가 서로 다른 섹션에 있을 수 있습니다.',
 'Search first term only':'첫 단어만 검색','Clear search':'검색 지우기','Reset filters':'필터 초기화','Retry search':'검색 재시도','Retry indexing':'색인 재시도','Technical details':'기술 정보',
 'Watching':'변경 감지 중','Indexed':'색인 완료','Updating…':'갱신 중…','Updating the search index…':'색인을 갱신하는 중…','Files changed · refresh after editing':'파일 변경됨 · 편집 후 새로고침',
 'Documents':'전체 문서','Accepted':'채택','Review · 365d+':'검토 후보 · 365일 이상','Historical':'과거 결정','Proposed':'제안','No date':'날짜 없음','Unlinked':'연결 없음','All documents':'모든 문서',
 'Decision map':'의사결정 지도','Topics':'주제','Links':'연결','Most connected':'연결이 많은 문서','Distinct directly linked documents · both directions':'양방향에서 중복을 제외한 직접 연결 문서 수',
 'Shared tags and words · inferred topics, not dependencies':'공통 태그와 단어로 추정한 주제입니다. 의존성을 뜻하지 않습니다.',
 'Explicit neighbors · select a document for directions':'직접 연결된 문서입니다. 문서를 선택하면 방향을 볼 수 있습니다.',
 'Top 6 groups · up to 10 neighbors each. Larger dots have more direct links. Select a group below the map to see all members.':'상위 6개 그룹에 각각 최대 10개 문서를 표시합니다. 큰 점일수록 연결이 많습니다. 그룹을 선택해 전체를 확인하세요.',
 'Shared word or tag · open a document to verify context.':'공통 단어 또는 태그입니다. 원문에서 맥락을 확인하세요.','Explicit direct neighbors.':'직접 연결된 문서입니다.',
 'No documents in this group.':'이 그룹에 해당하는 문서가 없습니다.','No repeated terms yet.':'공통 단어가 없습니다.','No explicit relationships yet.':'기록된 연결이 없습니다.',
 'Folders':'폴더','Source warnings':'원문 경고','Show more':'더 보기','Sorted by direct links.':'직접 연결이 많은 순서입니다.',
 'Awaiting a decision.':'결정을 기다리는 문서입니다.','Check source metadata. Age is unknown.':'날짜 정보가 없어 작성 시점을 알 수 없습니다.',
 'No resolved direct links. This can be intentional.':'확인된 직접 연결이 없습니다.','Ranked by distinct direct neighbors.':'중복을 제외한 직접 연결 수 기준입니다.',
 'Accepted at least 365 days ago by recorded date. Verify current applicability.':'기록일이 365일 이상 지난 채택 문서입니다. 현재도 유효한지 확인하세요.',
 'Superseded or deprecated. Check replacement links.':'대체 또는 폐기된 결정입니다. 후속 문서를 확인하세요.',
 'Explicit links':'직접 연결','Review signals':'검토 알림','Edit source':'원문 편집','Read saved version':'저장본 읽기','Related decisions':'관련 문서','Markdown document':'Markdown 원문','Save document':'저장','Move document':'문서 이동',
 'Changes stay in your local workspace. Moving preserves ID relationships; path links require review.':'변경 사항은 로컬에 저장됩니다. 이동 시 ID 연결은 유지되지만 경로 링크는 확인이 필요합니다.',
 'Raw source editing preserves the original document. ADR identity, status and replacement links are protected; use the CLI lifecycle workflow. Saving validates supported metadata with the CLI core; prose and architecture still require review.':'ID, 상태, 대체 관계 변경은 CLI에서 진행하세요. 저장 시 메타데이터만 검사합니다.',
 'No linked decisions yet. Connections appear when they are explicitly recorded in document metadata.':'아직 연결이 없습니다. ADR 메타데이터, PDF 링크 또는 문서 번호 인용을 확인하세요.',
 'Previous':'이전','Next':'다음','Previous connections':'이전 연결','Next connections':'다음 연결','Show relation table':'목록 보기','Show connection lines':'연결선 보기','All modules':'전체 모듈',
 'Local diagnostics':'로컬 진단','Session totals · memory only · no document content':'현재 세션 통계 · 문서 내용은 기록하지 않습니다',
 'Search samples':'검색 표본','Median':'중앙값','Stale responses':'제외한 응답','Last read':'최근 읽기','Index time':'색인 시간','Reads':'읽기 횟수',
 'Operation':'작업','Attempts':'시도','Last run':'최근 소요 시간','Failures':'실패','index':'색인','search':'검색','read':'읽기','save':'저장','move':'이동','preview':'미리보기',
 'Search once to see median and p95 latency. Reading a document is counted separately.':'검색을 실행하면 중앙값과 p95 지연 시간이 표시됩니다. 문서 읽기는 별도로 집계합니다.',
 'Last 100 searches, oldest first. Timing includes input delay and two animation frames. Zero matches count as a successful search.':'최근 검색 최대 100건입니다. 입력 대기와 화면 갱신을 포함하며 결과 0건도 성공으로 집계합니다.',
 'Discard unsaved changes?':'저장하지 않은 변경 사항을 버릴까요?'
};
let lang=globalThis.localStorage?.getItem('adr-language')==='ko'?'ko':'en';
export function t(label){return lang==='ko'&&Object.hasOwn(ko,label)?ko[label]:label;}
export function local(en,korean){return lang==='ko'?korean:en;}
const labels=new WeakMap();
function bind(node){
  if(!node||node.nodeType!==3)return;
  const old=labels.get(node);
  const key=old&&node.data===old.value?old.key:node.data;
  if(!Object.hasOwn(ko,key))return;
  const value=t(key);
  labels.set(node,{key,value});
  if(node.data!==value)node.data=value;
}
export function installSettings(onChange){
  const settings=document.createElement('dialog');
  settings.id='preferences';
  settings.innerHTML='<h2>Settings</h2><fieldset><legend>Language</legend><label><input type="radio" name="lang" value="ko">한국어</label><label><input type="radio" name="lang" value="en">English</label></fieldset><button>Close</button>';
  document.body.append(settings);
  const open=document.getElementById('settings');
  open.onclick=()=>settings.showModal();
  settings.querySelector('button').onclick=()=>settings.close();
  function update(){
    document.documentElement.lang=lang;
    settings.querySelector('input[value="'+lang+'"]').checked=true;
    document.querySelector('#search').placeholder=t('ID, title or text');
    document.querySelector('#refresh').title=t('Refresh files');
    document.querySelector('#refresh').setAttribute('aria-label',t('Refresh files'));
    for(const node of document.querySelectorAll('aside>label,aside>button,#overview,#resume,#settings,#refresh,header h1,header p,.panel>h2:not(#reader h2),.panel:not(#reader)>p,#reader>button,#reader>label,#reader .editor-actions button,#reader .editor-policy,#reader p[role=status],#diagnostics summary,#diagnostics th,#diagnostics .diagnostic-body>p,#preferences h2,#preferences legend,#preferences button,#file-preview .file-top button')){
      if(node.matches('#reader h2'))continue;
      node.childNodes.forEach(bind);
    }
  }
  settings.onchange=e=>{
    lang=e.target.value;
    localStorage.setItem('adr-language',lang);
    update();
    onChange();
  };
  update();
  return update;
}
