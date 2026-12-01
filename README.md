# CAMPUS_test

원본 [CAMPUS](https://github.com/daaaaami-0114/CAMPUS)의 코드를 통합한 테스트 사이트입니다. 원본 저장소 및 브랜치는 변경하지 않았습니다.

## 실행

Node.js 22 이상을 설치한 후 이 저장소 폴더에서 다음을 실행하세요. 추가 패키지 설치는 필요하지 않습니다.

```sh
npm start
```

[로컬 지도](http://127.0.0.1:4173/CAMPUS_test/)에 접속하세요. 파일을 더블클릭하는 file:// 방식은 TXT fetch 및 위치 기능 때문에 지원하지 않습니다.

```sh
npm test
npm run audit
```

## GitHub Pages

저장소 Settings → Pages → Deploy from a branch → main / (root) → Save로 설정합니다. 현재 연결 도구에는 Pages 설정 변경 기능이 없어 활성화 여부는 별도 확인이 필요합니다. 모든 링크와 데이터 경로는 상대 경로이므로 `/CAMPUS_test/` 하위 경로에서 동작합니다.

활성화 후 예상 주소: https://daaaaami-0114.github.io/CAMPUS_test/ (배포 완료를 확인하기 전에는 실행 완료 주소로 간주하지 마세요.)

## 원본과 통합 범위

- 메인 디자인, 필터, 카드, Google Maps Advanced Marker: `feature/home/index.html`.
- Plus Code 디코딩 및 현재 위치 watchPosition: `feature/map/map/map.js`.
- 안내 페이지: 사용자 지정 최신 `feature/map/맵x 제휴정보 최종` → `partners.html`. 원본 CSS와 내부 JavaScript 전체를 그대로 보존했습니다. 지도 복귀 링크와 지도 제외 TXT 원문 펼침 영역만 연결했습니다.
- 제휴 데이터: `feature/stores` TXT 10개와 확장자가 없는 `총학생회 제휴` 1개. `data/original/`에 원본 바이트 그대로 저장합니다. CSV 변환은 하지 않았습니다.
- TXT 424건 중 350건의 위치를 해석합니다. 나머지 74건의 혜택도 삭제하지 않으며 안내 페이지 하단에서 원문과 제외 이유를 확인할 수 있습니다.
- 수정본 안내 페이지는 416건입니다. 예를 들어 디자인대학 안내는 6건, TXT는 15건입니다. 서로 다른 자료를 자동으로 덮어쓰거나 혜택·기간을 추정하지 않습니다.

파일별 출처와 불가피한 추가 코드의 이유는 [통합 기록](docs/INTEGRATION.md), 제외 항목과 좌표 충돌은 [데이터 점검 결과](docs/data-audit.json), 수정본 출처는 [안내 페이지 기록](docs/board-source.json)을 확인하세요.

## Google Maps API 설정

`js/config.js`는 원본의 공개 웹용 키와 테스트 지도 ID를 유지합니다. 웹용 키는 브라우저에 보이므로 코드에 숨기는 것으로 보호할 수 없습니다. Google Cloud에서 해당 키의 Websites 제한 및 API 제한을 설정해야 합니다. 관리자 설정은 이 작업에서 조회하거나 변경하지 않았습니다.

- 허용 웹사이트 예: `https://daaaaami-0114.github.io/*`, 개발 시 `http://127.0.0.1:4173/*`, `http://localhost:4173/*`.
- API 제한: Maps JavaScript API. API 활성화 및 결제 계정 연결이 필요합니다.
- 도메인 제한은 다른 도메인에서 무단 사용을 줄이지만, 같은 GitHub Pages 사용자 도메인의 다른 경로를 완전히 격리하지는 못합니다. 경로만으로 보안을 보장하지 마세요.
- 배포 전에 키 관리자에게 실제 제한, 사용량 및 할당량을 확인하세요. 필요하면 별도의 제한된 테스트 키로 `js/config.js`를 교체합니다.
- `DEMO_MAP_ID`는 테스트용이며 운영 배포에는 본인의 지도 ID를 권장합니다.

근거: [Google Maps 보안 안내](https://developers.google.com/maps/api-security-best-practices).

현재 위치는 HTTPS 또는 localhost와 사용자의 위치 권한이 필요합니다. 위치를 별도 서버·분석 도구·저장소에 저장하거나 전송하는 코드는 추가하지 않았습니다. 지도 서비스 자체는 Google Maps를 사용합니다.
