# Google 연구 문서와 실제 구현 대조

검토일: 2026-12-16. 사용자 제공 연구 문서의 전체 텍스트를 읽고 소스와 대조했다. 이전 Gemini 링크를 이 문서로 대체한다. 외부 보고서는 저장소와 OnMaru에 직접 접근하지 못했다고 명시하므로, 그 진단을 기능 부재의 증거로 취급하지 않는다.

## 평가 결과

방향은 유효하다. Markdown/Git 원본 유지, CLI와 데스크톱의 해석 통일,
어휘 검색 기준선부터 평가, 원문 근거를 확인할 수 있는 화면, 과밀 그래프의
점진 공개를 우선한다. Electron 재작성·벡터 DB·챗봇을 먼저 도입할 근거는 없다.
그러나 보고서의 모든 결함 진단과 제시 수치를 그대로 제품 계약으로 채택하지 않는다.

| 보고서의 문제 제기 | 실제 소스에서 확인한 상태 | 이번 조치 / 남은 일 |
| --- | --- | --- |
| ADR 작성 여부 판정 부재 | `significance`, 7항목 점수와 분류 표 존재 | 유지. 별도의 4문항 판정기로 대체하지 않음 |
| 작성 전 기존 문서 조회 부재 | RECORD에서 `related` 의무 호출, 정밀 조회용 `search` 존재 | 기존 게이트 유지. 조회 결과 원문·상태 확인 보강 |
| 사실/추론 분리 부재 | 회고 ADR의 Evidence/Inference/Unknown 구분 의무 | 기존 계약 유지, 일반 검토·질의에도 근거 구분 확대 |
| 수명주기·인간 확인 부재 | 상태 머신, supersede preview와 승인 절차 존재 | Electron raw 편집의 ID·상태·대체 필드 변경 차단 추가 |
| 비기술 영향·독자별 설명 부족 | 인터뷰에 driver/downside/revisit 질문 존재, 역할별 안내는 약함 | 비용·일정·학습·운영 영향과 역할별 설명 참조 추가 |
| 템플릿 외 문서 수용 부족 | 데스크톱 자유 Markdown 허용, CLI는 엄격한 스키마 | 읽기 기본 화면 추가. 새 프로필/상태는 아직 미구현 |
| CLI/JS 파서 불일치 | 두 구현 존재. JS가 일부 값을 조용히 오해 가능 | 공통 Python 파서로 스캔 전환, 지원 subset fixture와 미지원 YAML 경고 추가. 일반 YAML 지원은 미완료 |
| 검색·근거 위치 부족 | Electron title/path만 검색, CLI 검색과 계약 별도 | SQLite 섹션 검색과 snippet·행 표시·섹션 이동·source hash 확인 구현 |
| 대규모 전역 그래프 문제 | 이미 1홉·6개 페이지·모듈 개요 사용 | 숨겨진 전체 텍스트 렌더 제거·조회 개선. 화면별 가독성 평가는 남음 |
| 배포 일관성 없음 | VERSION·manifest 동기화·harness parity 검사 이미 존재 | 기존 체계 유지. 설치 파일 해시 진단은 별도 과제 |

이번 스킬 변경은 별도 4개 스킬을 생성하는 대신 기존 스킬 안에 작성·검토·질의·관계
탐색 책임을 분리했다. 새 CLI가 있는 것처럼 안내하지 않는다. `.adr-toolkit.json`을
`.adr-toolkit.yml`로 임의 변경하지 않으며, `draft`, `active`, `amended` 같은 상태를
현재 ADR 상태 머신에 추가하지 않는다. 검토 질문도 기존 라운드당 최대 3개를 유지한다.

## 보고서에서 수정해야 할 기술 전제

- **SQLite BM25:** 일반적인 BM25 설명을 SQLite 점수에 그대로 적용하면 안 된다.
  FTS5 `bm25()`는 좋은 결과가 더 작은 점수를 갖도록 음의 부호를 사용한다.
  일반 BM25 설명의 큰 점수 우선 정렬을 그대로 적용하면 결과가 뒤집힌다.
  상태 계수를 조정할 때도 부호와 정렬 방향을 확인하고, 관련도와 현행/과거 정책을
  명시적인 정렬 계약으로 평가한다.
  [SQLite FTS5 공식 설명](https://sqlite.org/fts5.html#the_bm25_function)
- **한국어·기호:** trigram MATCH는 3글자 미만 질의를 처리하지 못한다. FTS 문자열을
  인용해도 tokenizer가 지운 `C++` 등의 기호 의미가 복구되지는 않는다.
  정확 식별자와 짧은 한국어 fallback을 따로 평가해야 한다. `LIKE ... ESCAPE`는
  trigram 인덱스 최적화를 사용할 수 없으므로 정확성과 실행 비용을 함께 측정한다.
  [SQLite trigram 제한](https://sqlite.org/fts5.html#the_trigram_tokenizer)
- **그래프 임계치:** 35노드·밀도 2.5는 검증된 제품 기준이 아니다. 글자 길이,
  화면 크기·차수·읽기 과제와 함께 시험할 후보값이다. 2홉 기본 확장도 보류한다.
- **품질 목표:** Recall 75%, +5%p, p95 50ms, 인젝션 방어 100%는 달성 결과가 아니다.
  표본·관련도 라벨·장비·오류율을 공개해야 하며, 테스트 통과는 모든 공격 방어를 뜻하지 않는다.
- **코어 통합:** Python stdio 브리지는 타당한 후보지만 Python 배포·버전·취소·출력 제한을
  먼저 설계한다. Electron의 SQLite 직접 접근까지 동시에 추가하면 두 런타임의 스키마·ABI
  의존성이 생긴다. 첫 통합에서는 하나의 코어 API를 통해 읽고 쓰는 방안부터 비교한다.

## 10k+ 후보 7개 재확인

GitHub API 조회일 2026-12-16. 스타는 적합성 점수가 아니다. 라이선스 열은 API 표기이며,
실제 복사·번들 도입 전에 대상 파일의 원문 조건도 확인한다. 이번 변경에서 아래 코드를 복사하지 않았다.

| 저장소 | 스타 | API 라이선스 | 활용 판단 |
| --- | ---: | --- | --- |
| [architecture-decision-record](https://github.com/architecture-decision-record/architecture-decision-record) | 17,654 | NOASSERTION | 작성·검토 패턴 참고. 이전 joelparkerhenderson URL은 이 저장소로 연결됨 |
| [Backstage](https://github.com/backstage/backstage) | 35,055 | Apache-2.0 | 서비스·문서 카탈로그 모델 참고, 포털 전체 도입 보류 |
| [Logseq](https://github.com/logseq/logseq) | 45,888 | AGPL-3.0 | 백링크·저마찰 입력 UX 참고, 코드 복제 안 함 |
| [Tantivy](https://github.com/quickwit-oss/tantivy) | 16,589 | MIT | 검색 기준선의 한계가 측정되면 한국어·배포 비용과 함께 비교 |
| [LanceDB](https://github.com/lancedb/lancedb) | 12,089 | Apache-2.0 | 의미 검색 필요성이 입증된 뒤 선택 후보 |
| [AnythingLLM](https://github.com/Mintplex-Labs/anything-llm) | 69,274 | MIT | 인용·원문 확인 UX 참고, 챗봇 중심 제품으로 전환하지 않음 |
| [Cytoscape.js](https://github.com/cytoscape/cytoscape.js) | 11,336 | MIT | 관계 상호작용 요구가 확인되면 제한된 서브그래프에 사용 검토 |

첫 저장소의 [LICENSE.md](https://github.com/architecture-decision-record/architecture-decision-record/blob/main/LICENSE.md)를
직접 조회했다. 저자 자신의 작업은 CC-BY-NC-SA-4.0 또는 OGL-UK-3.0 선택이며,
외부 기여/템플릿은 원저작물 조건을 확인하도록 명시한다. 보고서에 실린 CTAN 문서는
이 저장소의 라이선스 근거가 아니다. 단일 MIT/GPL 프로젝트로 분류하지 않는다.

## 다음 구현 순서와 중단 기준

1. 공통 코어 경계: 현재 지원되는 metadata·identity·status·relation·diagnostic DTO를
   명시하고 골든 fixture를 늘린다. 완전한 YAML·MADR 모든 버전 지원을 먼저 약속하지 않는다.
2. 로컬 검색 실험: 재생성 가능한 임시 SQLite FTS5로 섹션·경로·content hash·상태를
   검색한다. 원본은 읽기 전용, 실험 인덱스는 저장소 밖에 둔다. FTS 기능 유무 진단 포함.
3. OnMaru 평가: 식별자·한국어·본문 용어·현행/과거·무근거 질문을 사람이 라벨링한
   질의셋으로 비교한다. 제목에서 자동 추출한 질의를 자연어 품질 평가로 포장하지 않는다.
4. 제품 연결: 인덱스 edit/delete/move/branch freshness, 결과의 원문 섹션 점프,
   지원되지 않는 메타데이터 표시를 구현한 뒤 Electron 검색에 연결한다.
5. 편집·정리: CLI 검증 연동, 이동 dry-run·영향 링크 목록·복구/롤백 검증을 우선한다.
   현재 보수적인 이동 거부를 링크 자동 복구 구현으로 설명하지 않는다.
6. 역할별 읽기·비교를 사용자로 검증한다. 스킬의 근거·반론·질문 부담은 사람이 평가하며
   파서 테스트 개수를 스킬 판단 품질 지표로 대신하지 않는다.
7. 어휘 불일치가 주요 실패로 남는 경우에만 임베딩·hybrid·reranker·RAG를 비교한다.
   모델·청킹 버전, 외부 전송 범위, 인용·무응답·실패 시 fallback을 별도 계약으로 둔다.

후속 구현으로 Python 공통 파서 기반 스캔·저장 전 메타데이터 검증, 재생성 가능한 SQLite FTS5/BM25 섹션 검색, 원문 해시·섹션 이동, 링크 영향 이동 미리보기를 추가했다. 임베딩·RAG·링크 자동 복구는 아직 구현되지 않았다.
이번 변경의 실제 제공 기능과 검증 결과는 `observatory-review.md` 및 `handoff.md`에 기록한다.

후속 구현의 실제 계약·요구 런타임·평가 한계는 [workspace-search.md](workspace-search.md)를 참조한다.
