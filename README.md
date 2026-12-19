# GrowBook — 아이 칭찬 스티커판

7살 아이와 부모가 휴대폰 한 대를 같이 보며 쓰는 생활수칙 웹앱. 습관을 하면 담당 포켓몬 스티커가 판에 붙고, 칭찬으로 별을 받을수록 아이와 함께 고른 **파트너 포켓몬 한 마리**가 알에서 깨어나 자랍니다.

- 주소: https://hyperkwonhyukmin.github.io/growbook/ (GitHub Pages, 별도 도메인 없음)
- 저장: 휴대폰 브라우저에 먼저 저장하고, **가족 기록**에 연결하면 엄마·아빠 휴대폰이 한 기록을 함께 씁니다(Cloudflare Worker `growbook-sync`, 설정 → 가족).
  1. 첫 휴대폰: 엄마 아빠 → 설정 → 가족 → **가족 기록 만들기**
  2. 다른 휴대폰: 첫 휴대폰의 **다른 휴대폰 연결하기** QR을 카메라로 찍기(홈 화면 앱이면 '연결 주소 복사'로 받은 주소를 붙여 넣기)
- 첫 화면은 아이와 함께 보는 화면이고, 칭찬·벌점·보상·설정은 아래 메뉴의 **엄마 아빠** 뒤에 있습니다(비밀번호 네 자리, 선택).

## 실행

```powershell
npm install
npm run dev        # http://127.0.0.1:5180
npm run worker:dev # 가족 기록 서버 http://127.0.0.1:8787 (개발 서버가 이것을 씀)
npm test           # 별 원장·벌점·습관 규칙 테스트
npm run build      # 타입 검사 + dist/ 빌드
```

화면 확인(개발 서버를 켠 상태에서):

```powershell
node scripts/shots.mjs       # 360·390·430px 캡처 → .cache/shots, 가로 넘침·콘솔 오류 보고
node scripts/flow-check.mjs  # 처음 여는 안내·습관·잠금·칭찬·벌점·보상·갈래·졸업·항목 추가를 끝까지 눌러 봄
node scripts/sync-check.mjs  # 휴대폰 두 대(브라우저 두 개)로 가족 기록을 함께 쓰는지 (로컬 Worker 를 직접 띄우고 끔)
```

두 스크립트는 예시 기록(`scripts/fixture.mjs`)을 브라우저에 넣고, 설치된 Chrome 을 씁니다.

## 배포

`main`에 올리면 `.github/workflows/pages.yml`이 테스트·빌드 후 Pages 로 배포합니다. 처음 한 번 저장소 **Settings → Pages → Source: GitHub Actions** 를 골라야 합니다. 무료 계정의 Pages 는 **저장소가 공개**여야 합니다.

가족 기록 서버는 `worker/`·`wrangler.jsonc` 가 바뀌면 `.github/workflows/worker.yml` 이 배포합니다. 저장소 **Settings → Secrets and variables → Actions** 에 `CLOUDFLARE_API_TOKEN`(Workers 편집 권한, 다른 앱의 공용 배포 토큰이면 됨)과 `CLOUDFLARE_ACCOUNT_ID` 가 있어야 합니다. 없으면 배포를 건너뛰고 경고만 남깁니다. 첫 배포 뒤 한 번 Cloudflare 대시보드 **Workers & Pages → growbook-sync → Settings → Domains & Routes → Add → Custom domain** 에 `growbook-sync.hyperkwon.com` 을 붙입니다.

## 비밀번호를 잊었을 때

되찾는 방법은 없습니다. 가족 기록에 연결돼 있으면 다른 휴대폰에서 설정 → 기본 → 비밀번호를 바꾸면 됩니다(모든 휴대폰에 같이 적용). 혼자 쓰는 휴대폰이면 브라우저에서 이 사이트의 저장 데이터를 지우고 처음부터 다시 시작해야 합니다(기록도 함께 지워집니다). 그래서 설정 → 백업에서 가끔 파일로 받아 두는 것을 권합니다.

## 포켓몬 데이터

- `src/data/pokemon.json`(1025마리 이름·타입·진화 관계)은 `../pocketDogam/cache`(PokeAPI 원본)에서 `npm run pokemon`으로 만듭니다.
- **그림 파일은 저장소에 넣지 않습니다.** 공개 사이트라 재배포가 되기 때문입니다. 화면은 PokeAPI 그림 저장소(`raw.githubusercontent.com/PokeAPI/sprites`)를 직접 불러옵니다.
- 포켓몬 이름과 그림은 닌텐도·게임프리크·포켓몬 컴퍼니의 저작물입니다. 집에서 개인적으로만 씁니다.
