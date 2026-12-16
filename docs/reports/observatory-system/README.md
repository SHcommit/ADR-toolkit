# ADR Toolkit 시각 보고서

[report.html](report.html)을 브라우저에서 열면 파이프라인과 화면 설계를 볼 수 있다.
외부 서버나 CDN이 필요하지 않은 단일 파일이다.

- `report.json`: 내용·그림·화면 설계의 정본. 수정은 여기에서 한다.
- `report.html`: report-builder 엔진으로 생성한 결과. 직접 수정하지 않는다.
- `visual-plan.md`: 선택한 그림과 근거·레이아웃 판단.
- `runtime-storyboard.md`: report.json에서 생성한 검색·저장 실행 계약.
- `visual-suggestions.md`: 자동 후보 목록. 모두 채택한 것은 아니다.
- `browser-validation.json`: 최종 보고서 브라우저 검수 결과.
- `wireframe-1440.png`, `wireframe-390.png`, `pipeline.png`: 보고서를 렌더한 검수 이미지.
- `validate-report.cjs`: 상호작용·폭·정적 대안 회귀 검사.

아키텍처 템플릿의 필수 6개 섹션을 유지하고 사용자 흐름·화면 설계·공개 사용성 검토 3개 섹션을
추가했다. 화면은 실제 Electron 캡처가 아닌 재구성 제안이다. 제품 테스트 수와
OnMaru 검색 사례는 직전 검증 기록을 인용한 것이며, 이 요청에서 다시 실행한
제품 테스트처럼 표시하지 않는다.

재생성은 설치된 report-builder 경로를 `REPORT_BUILDER_DIR`로 지정한 뒤 실행한다.

```sh
.venv/bin/python "$REPORT_BUILDER_DIR/scripts/validate_report.py" docs/reports/observatory-system/report.json
.venv/bin/python docs/reports/observatory-system/build.py --skill-dir "$REPORT_BUILDER_DIR"
node docs/reports/observatory-system/validate-report.cjs
```

검사에는 `apps/observatory`의 Playwright와 설치된 Chromium이 필요하다. 기본 브라우저
위치가 다르면 `REPORT_CHROMIUM_EXECUTABLE`에 headless Chromium 실행 파일 경로를
지정한다. 그림 재생과 wireframe 상호작용은 기본 엔진을 사용하며 React는 추가하지 않는다.

밝은 테마·4개 화면 폭·상태 전환·인쇄 단계 보존·모션 감소 환경·JS 없는 실행 단계
대안을 확인했다. 다크 테마의 시각 품질, 스크린리더, 제품 Electron의 네이티브 UI는
이번 보고서 검수 범위에 포함하지 않았다.

최종 공개 사용성 판단은 `open-source-review.md`에 기록했다. `product-review/`의
이미지는 실제 빌드한 제품 renderer를 테스트 문서와 mock bridge로 연 결과다.
실제 Electron 창·OS 파일 대화상자나 외부 사용자의 평가로 해석하지 않는다.
제품 화면 검사는 `apps/observatory`에서 `npm run build` 후 `npm run test:ui`로
실행하며, 브라우저 경로는 `UI_CHROMIUM_EXECUTABLE`, 결과 경로는 `UI_SMOKE_OUTPUT`으로
지정할 수 있다. 검사 서버와 브라우저는 종료 시 닫는다.

S-01 검색 영역은 wireframe 엔진의 screen `html`/`customCss` 확장을 사용한다.
입력과 선택은 가능한 시안이며 결과 목록은 고정 예시다. 실제 Electron 검색을
호출하지 않는다. 상태 전환 시 입력·필터 보존, 포커스, 결과→읽기 이동은
보고서 브라우저 검수에 포함한다. 이 확장을 지원하는 report-builder 엔진이 필요하다.
