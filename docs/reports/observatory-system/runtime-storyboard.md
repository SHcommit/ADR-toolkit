# 실행 스토리보드

report.json의 runtime-sequence 데이터에서 생성한다. 직접 수정하지 않는다.

설명할 실행 순서이며 실제 호출 로그나 지연 측정이 아니다.

## 현재 구현 · 검색 입력이 근거 목록으로 돌아오는 경로

시나리오: query-runtime

OTLP credential처럼 본문 속 표현을 찾는 요청 한 건을 따라가 보세요.

### 1. 검색어와 필터를 전달합니다

Electron 렌더러 · src.js → Electron main.cjs + core-bridge.cjs

사용자가 검색어를 입력하면 화면이 잠시 입력을 모은 뒤 질의와 상태·폴더 조건을 보냅니다. 오래된 응답은 새 검색 결과를 덮어쓰지 않습니다.

- 입력: query·status·folder·offset·root
- 출력: workspace:search 요청
- 조건: 현재 선택한 workspace와 root가 같아야 함
- 실패: 작업 공간이 바뀌었으면 거부
- 근거: apps/observatory/src.js · requestSearch / main.cjs · requireWorkspace
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 2. 로컬 검색 코어를 실행합니다

Electron main.cjs + core-bridge.cjs → Python workspace.search

메인 프로세스는 요청을 직렬 큐에 넣고 Python 명령을 인자 배열로 실행합니다. 검색어를 셸 명령이나 SQL 코드로 실행하지 않습니다.

- 입력: 검증된 workspace와 query
- 출력: workspace search 실행
- 조건: 실행 파일과 외부 캐시 경로가 필요함
- 실패: Python 부재·타임아웃·응답 제한은 오류로 반환
- 근거: apps/observatory/core-bridge.cjs · invoke/searchWorkspace
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 3. 질의 길이에 맞게 검색합니다

Python workspace.search → 외부 캐시 SQLite FTS5

세 글자 이상인 항목은 trigram 검색을 쓰고 짧은 항목은 문자열 조건으로 확인합니다. 코드 식별자는 원래 표기와 분리된 단어를 함께 검색합니다.

- 입력: 따옴표 처리한 literal 질의와 필터
- 출력: 매칭 섹션 후보
- 조건: 최대 256자·32항목, SQL 예산 3초
- 실패: 시간을 넘으면 필터를 좁히도록 안내
- 근거: core/workspace.py · normalize/search
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 4. 일치 섹션과 순위를 반환합니다

외부 캐시 SQLite FTS5 → Python workspace.search

정확한 문서 ID와 경로를 먼저 두고 나머지는 FTS5 점수로 정렬합니다. 한 문서에서는 가장 잘 맞는 섹션 하나만 선택합니다.

- 입력: 일치 섹션·메타데이터·해시
- 출력: 총 문서 수와 최대 50개 결과
- 조건: 캐시가 현재 root에 속해야 함
- 실패: 캐시가 없거나 호환되지 않으면 새로 고침 필요
- 근거: core/workspace.py · search의 exact_priority/ranked
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 5. 근거가 있는 결과를 돌려줍니다

Python workspace.search → Electron main.cjs + core-bridge.cjs

제목만이 아니라 섹션 이름, 원문 행, 짧은 발췌와 content hash를 JSON으로 전달합니다. 검색 순위는 문서의 승인 여부를 새로 판단하지 않습니다.

- 입력: 선택된 검색 결과
- 출력: 결과 DTO
- 조건: 정상 JSON 응답이어야 함
- 실패: 코어 오류는 성공한 빈 검색으로 감추지 않음
- 근거: commands/workspace.py / core-bridge.cjs
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 6. 원문을 열 수 있는 목록을 표시합니다

Electron main.cjs + core-bridge.cjs → Electron 렌더러 · src.js

화면은 스니펫을 안전한 텍스트로 표시합니다. 결과를 클릭하면 원문 해시를 다시 확인한 뒤 해당 섹션을 열고, 파일이 바뀌었다면 Refresh files를 안내합니다.

- 입력: 결과·총 수·snapshot 정보
- 출력: 문서 선택과 근거 읽기
- 조건: 클릭 시 source hash가 같아야 함
- 실패: 오래된 문서는 읽기를 거부하고 갱신 요구
- 근거: src.js · render/read / main.cjs · workspace:read
- 상태: [✓ 구현 확인 · 동작 순서 설명]

## 현재 구현 · 수정한 원문이 검증을 거쳐 저장되는 경로

시나리오: save-runtime

이번에는 사용자가 Save document를 눌렀을 때 무엇이 쓰기를 막는지 보세요.

### 1. 저장할 원문과 읽었던 내용을 보냅니다

Electron 원문 편집 화면 → main.cjs + workspace.cjs

수정 중인 내용을 잃지 않도록 저장 작업 동안 현재 편집 입력을 잠급니다. 화면은 읽을 당시의 원문도 함께 전달합니다.

- 입력: expected·새 body·path·root
- 출력: workspace:save 요청
- 조건: 파일은 열린 workspace의 Markdown이어야 함
- 실패: 작업 공간 변경·외부 변경은 저장 거부
- 근거: src.js · mutate / main.cjs · workspace:save
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 2. 같은 코어로 저장 전 검증합니다

main.cjs + workspace.cjs → Python validate_edit + schema

파일이 expected와 같은지 확인한 뒤 지원되는 ADR 메타데이터를 검사합니다. ID나 상태·대체 관계 변경은 원문 편집기로 우회할 수 없습니다.

- 입력: 기존 본문과 새 본문
- 출력: validate_edit 결과
- 조건: 보호 필드 불변·관리 ADR schema 준수
- 실패: 검증 오류면 원본을 쓰지 않음
- 근거: workspace.cjs · saveRecord / core/workspace.py · validate_edit
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 3. 검증 통과 또는 거부 사유를 반환합니다

Python validate_edit + schema → main.cjs + workspace.cjs

검증은 지원되는 메타데이터 범위입니다. 본문의 주장이 사실인지, 코드가 아키텍처 결정을 지키는지는 별도 검토 대상으로 남습니다.

- 입력: 검증 결과
- 출력: valid 또는 오류 사유
- 조건: 지원하지 않는 imported header는 보존
- 실패: 잘못된 날짜·누락 필드·수명주기 변경은 거부
- 근거: core/schema.py · validate_frontmatter
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 4. 확인한 파일을 교체합니다

main.cjs + workspace.cjs → 프로젝트 Markdown 파일

메인 측 파일 작업은 expected를 다시 비교하고 임시 파일을 만든 뒤 원본 이름으로 교체합니다. 저장 후에는 검색 스냅샷을 갱신합니다.

- 입력: 검증한 UTF-8 본문
- 출력: 저장된 Markdown
- 조건: 외부 변경 재확인·루트/심볼릭 링크 검사
- 실패: 독립 프로세스와의 최종 경쟁 구간은 남아 있음
- 근거: apps/observatory/workspace.cjs · saveRecord
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 5. 새 원문이 검색 갱신의 입력이 됩니다

프로젝트 Markdown 파일 → main.cjs + workspace.cjs

저장된 문서를 다시 스캔하면 내용 해시와 변경 섹션이 검색 캐시에 반영됩니다. 실제 소스와 인덱스의 권한은 계속 분리합니다.

- 입력: 저장된 원문
- 출력: 새 스캔·색인 결과
- 조건: 소스 쓰기와 색인 갱신은 별도 단계
- 실패: 저장 뒤 색인 실패는 자동 롤백을 보장하지 않음
- 근거: main.cjs · scan / core/workspace.py · scan
- 상태: [✓ 구현 확인 · 동작 순서 설명]

### 6. 갱신된 문서를 다시 읽습니다

main.cjs + workspace.cjs → Electron 원문 편집 화면

성공한 결과에서는 새 내용으로 읽기 화면을 다시 엽니다. 오류가 있으면 이유를 표시하며, 수명주기 변경은 기존 CLI 절차를 사용하도록 안내합니다.

- 입력: 갱신된 summary
- 출력: 읽기 화면 또는 오류 안내
- 조건: 완료 결과를 받은 경우
- 실패: 서명된 배포본·전체 시각 품질은 별도 검증
- 근거: src.js · mutate/read
- 상태: [✓ 구현 확인 · 동작 순서 설명]
