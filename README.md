# GrowBook — 아이 칭찬 스티커판

7살 아이와 부모가 휴대폰 한 대를 같이 보며 쓰는 생활수칙 웹앱. 습관을 하면 담당 포켓몬 스티커가 판에 붙고, 칭찬으로 별을 받을수록 아이와 함께 고른 **파트너 포켓몬 한 마리**가 알에서 깨어나 자랍니다.

- 주소: https://hyperkwonhyukmin.github.io/growbook/ (GitHub Pages, 별도 도메인 없음)
- 저장: **이 기기 브라우저(localStorage)에만**. 서버가 없어서 엄마·아빠 휴대폰끼리 자동으로 맞춰지지 않습니다(PLAN.md '다음 단계').
- 첫 화면은 아이와 함께 보는 화면이고, 칭찬·벌점·보상·설정은 아래 메뉴의 **엄마 아빠** 뒤에 있습니다(비밀번호 네 자리, 선택).

## 실행

```powershell
npm install
npm run dev        # http://127.0.0.1:5180
npm test           # 별 원장·벌점·습관 규칙 테스트
npm run build      # 타입 검사 + dist/ 빌드
```

화면 확인(개발 서버를 켠 상태에서):

```powershell
node scripts/shots.mjs       # 360·390·430px 캡처 → .cache/shots, 가로 넘침·콘솔 오류 보고
node scripts/flow-check.mjs  # 처음 여는 안내·습관·잠금·칭찬·벌점·보상·갈래·졸업·항목 추가를 끝까지 눌러 봄
```

두 스크립트는 예시 기록(`scripts/fixture.mjs`)을 브라우저에 넣고, 설치된 Chrome 을 씁니다.

## 배포

`main`에 올리면 `.github/workflows/pages.yml`이 테스트·빌드 후 Pages 로 배포합니다. 처음 한 번 저장소 **Settings → Pages → Source: GitHub Actions** 를 골라야 합니다. 무료 계정의 Pages 는 **저장소가 공개**여야 합니다.

## 비밀번호를 잊었을 때

되찾는 방법은 없습니다. 브라우저에서 이 사이트의 저장 데이터를 지우면 처음부터 다시 시작합니다(기록도 함께 지워집니다). 그래서 설정 → 백업에서 가끔 파일로 받아 두는 것을 권합니다.

## 포켓몬 데이터

- `src/data/pokemon.json`(1025마리 이름·타입·진화 관계)은 `../pocketDogam/cache`(PokeAPI 원본)에서 `npm run pokemon`으로 만듭니다.
- **그림 파일은 저장소에 넣지 않습니다.** 공개 사이트라 재배포가 되기 때문입니다. 화면은 PokeAPI 그림 저장소(`raw.githubusercontent.com/PokeAPI/sprites`)를 직접 불러옵니다.
- 포켓몬 이름과 그림은 닌텐도·게임프리크·포켓몬 컴퍼니의 저작물입니다. 집에서 개인적으로만 씁니다.
