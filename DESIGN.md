---
name: GrowBook
description: 냉장고에 붙인 칭찬 스티커판. 파란 바탕 위 흰 판에 한 일이 포켓몬 스티커로 남는다.
colors:
  blue: "#2f6bff"
  blue-deep: "#1f4fd6"
  blue-text: "#1f55e0"
  navy: "#14213d"
  yellow: "#ffd23f"
  yellow-deep: "#e6a800"
  yellow-soft: "#fff3c4"
  paper: "#ffffff"
  tint: "#eaf0ff"
  line: "#b9c6ea"
  line-soft: "#dde5f7"
  ink-2: "#47557a"
  ground-p: "#f1f4fc"
typography:
  display:
    fontFamily: "'Bagel Fat One', 'Pretendard Variable', Pretendard, sans-serif"
    fontSize: "clamp(27px, 9vw, 38px)"
    fontWeight: 400
    lineHeight: 1.12
  headline:
    fontFamily: "'Bagel Fat One', 'Pretendard Variable', Pretendard, sans-serif"
    fontSize: "25px"
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.25
  body:
    fontFamily: "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.45
  body-parent:
    fontFamily: "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.45
rounded:
  field: "14px"
  control: "16px"
  ticket: "18px"
  cell: "20px"
  board: "26px"
  pill: "99px"
spacing:
  gutter: "14px"
  stack: "14px"
  board-gap: "16px"
  board-pad: "18px"
  grid-row: "12px"
  grid-col: "8px"
components:
  button-yellow:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.navy}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "52px"
  button-navy:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "52px"
  button-ghost:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "52px"
  button-ghost-armed:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
  button-big:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.navy}"
    rounded: "22px"
    padding: "0 44px"
    height: "64px"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.field}"
    padding: "0 14px"
    height: "52px"
  field-invalid:
    backgroundColor: "{colors.yellow-soft}"
    textColor: "{colors.navy}"
  board:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.board}"
    padding: "18px 14px 16px"
  habit-slot:
    rounded: "{rounded.cell}"
    height: "104px"
  habit-slot-done:
    backgroundColor: "{colors.tint}"
    rounded: "{rounded.cell}"
  kid-tabs:
    backgroundColor: "{colors.navy}"
    rounded: "24px"
    padding: "6px"
    height: "68px"
  kid-tab-on:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.navy}"
    rounded: "{rounded.ticket}"
    height: "56px"
  ticket:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.ticket}"
    height: "84px"
  ticket-stub-on:
    backgroundColor: "{colors.yellow}"
    textColor: "{colors.navy}"
    width: "88px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.cell}"
    padding: "14px 16px"
  card-accent:
    backgroundColor: "{colors.yellow-soft}"
    textColor: "{colors.navy}"
    rounded: "{rounded.cell}"
  seg-on:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    rounded: "12px"
    height: "44px"
  toast:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    height: "52px"
---

# Design System: GrowBook

## Overview

**Creative North Star: "냉장고 칭찬 스티커판"**

선명한 파란 바탕이 냉장고 문이고, 그 위에 흰 판이 붙어 있다. 아이가 한 일은 흰 테두리로 오려 낸 포켓몬 스티커가 되어 판에 남고, 아직 하지 않은 자리는 점선 칸과 옅은 실루엣으로 비어 있다. 화면에서 가장 화려한 것은 언제나 포켓몬 공식 그림이고, UI 색은 파랑·남색·흰색·노랑 넷으로 그 그림을 받쳐 준다. 판은 좋은 것만 쌓이는 곳이라 빨강·초록 같은 판정 색, 진행 막대, 연속 기록이 아이 화면에 없다.

하나의 체계 안에 두 가지 말씨가 있다. **아이 화면(kid)** 은 파란 바탕, 굵고 둥근 제목 글자, 크게 누르는 칸, 조금씩 비뚤게 붙은 스티커로 이루어진다. **부모 영역(parent)** 은 같은 색을 쓰되 옅은 바탕에 남색 윗줄을 두고, 그림자 없이 얇은 선으로 나눈 촘촘한 목록으로 바뀐다. 두 영역은 색·글꼴·모서리·별 표시를 공유하므로 한 제품으로 읽힌다.

밝은 화면 하나만 있다(어두운 모드 없음). 소리는 없다. 움직임은 스티커가 '탁' 붙는 것과 창이 올라오는 것 정도로 짧고, 기기의 움직임 줄이기 설정에서는 모두 꺼진다.

**Key Characteristics:**
- 파란 바탕(`blue`) 위 흰 판(`paper`), 글자는 남색(`navy`)
- 포켓몬 공식 그림을 흰 테두리 스티커로: 테두리는 크기에 비례, 부드러운 그림자, 조금 비뚤게
- 빈 자리는 3px 점선 칸과 옅은 실루엣
- 노랑은 별, 지금 고른 것, 한 화면의 한 가지 긍정 버튼에만
- 진행은 막대가 아니라 별 스티커 세기(`.tally`)와 한 문장
- 보상은 뜯는 선과 값 꼬리표가 있는 쿠폰
- 아이 화면 / 부모 영역, 한 체계의 두 말씨
- 480px 한 줄 화면, 넓은 화면에서도 가운데 한 줄

## Colors

파랑 한 가지 색상 계열에 노랑 하나를 얹은 팔레트다. 회색은 모두 파랑 쪽으로 기운 값이고, 순수한 검정·회색은 쓰지 않는다.

### Primary
- **스티커판 파랑** (`blue`, #2f6bff): 아이 화면과 처음 여는 안내의 바탕, 아이 화면 아래 메뉴 뒤 흐림막, 부모 기록의 '했어요' 점. 글자색으로는 쓰지 않는다.
- **깊은 파랑** (`blue-deep`, #1f4fd6): 파트너가 자랐을 때 화면 전체를 덮는 축하 바탕 한 곳.
- **글자 파랑** (`blue-text`, #1f55e0): 흰 바탕 위의 파란 글자와 그림 기호(개수 `3 / 5`, 링크, '별이 다 모였어요', 보상 그림, 받은 별 `+2`). 흰 바탕에서 읽히도록 `blue`보다 어둡다.

### Secondary
- **별 노랑** (`yellow`, #ffd23f): 별 배지, 채워진 별 스티커, 지금 고른 메뉴·목표·단계, 긍정 버튼.
- **짙은 별 노랑** (`yellow-deep`, #e6a800): 흰 바탕 위 별 그림의 색과 별 스티커의 윤곽. 노랑이 흰 바탕에서 사라지지 않게 한다.
- **옅은 노랑** (`yellow-soft`, #fff3c4): 부모 영역의 알림 바탕(아직 안 준 보상, 오늘 줄, 졸업 추천, 칭찬 점수 알약)과 입력 오류 바탕.

### Neutral
- **남색 잉크** (`navy`, #14213d): 모든 본문 글자, 아이 메뉴 판, 부모 윗줄, 켜진 선택 조각, 알림, 초점 테두리.
- **둘째 잉크** (`ink-2`, #47557a): 보조 설명, 표 머리, 꺼진 선택 조각의 글자.
- **종이** (`paper`, #ffffff): 판, 쿠폰, 말풍선, 부모 카드, 아래에서 올라오는 창.
- **옅은 파랑 면** (`tint`, #eaf0ff): 스티커가 붙은 칸의 바탕, 그림 기호 받침, 숫자 조절 버튼, 눌렀을 때의 면.
- **점선** (`line`, #b9c6ea): 빈 칸의 점선, 입력 칸과 테두리 버튼의 2px 선, 쿠폰의 뜯는 선.
- **옅은 선** (`line-soft`, #dde5f7): 부모 카드의 1px 테두리와 목록 사이 선.
- **부모 바탕** (`ground-p`, #f1f4fc): 부모 영역 전체 바탕.

### Named Rules
**노랑 아끼기 규칙.** 노랑은 별, 지금 고른 것, 그 화면의 한 가지 긍정 버튼에만 쓴다. 꾸밈이나 구역 나누기에 노랑을 쓰면 '지금 여기'라는 뜻이 사라진다.

**판정 색 없음 규칙.** UI 색으로 빨강과 초록을 쓰지 않는다. 오류는 남색 테두리와 옅은 노랑 바탕, 취소된 기록은 줄 긋기, 벌점은 색이 아니라 부모 영역의 옅은 파랑 알약으로 나타낸다. 포켓몬 그림 자체의 빨강·초록은 그림의 것이므로 그대로 둔다.

**파란 바탕 글자 규칙.** 파란 바탕 위 글자는 흰색, 16px 이상, 굵기 600 이상이다(흰색과 `blue`의 대비는 계산값 약 4.5:1로 여유가 없다). 흰 바탕 위에서 파란 글자가 필요하면 `blue`가 아니라 `blue-text`를 쓴다.

## Typography

**Display Font:** Bagel Fat One (없으면 Pretendard Variable)
**Body Font:** Pretendard Variable (없으면 -apple-system, Apple SD Gothic Neo, Malgun Gothic)

**Character:** 풍선처럼 통통한 제목 글자가 스티커판의 손글씨 제목 구실을 하고, 본문은 굵기 차이가 뚜렷한 Pretendard가 맡는다. 제목 글꼴은 굵기가 하나(400)뿐이라 크기로만 위계를 만든다.

### Hierarchy
- **Display** (400, `clamp(27px, 9vw, 38px)`, 1.12): 아이 화면 맨 위 제목. 처음 여는 안내와 축하 화면 제목은 34px, 내 친구 이름은 32px. 파란 바탕 위에서 흰 글자에 남색 받침을 단다.
- **Headline** (400, 25px, 1.2): 흰 판의 제목('아침에 할 일'). 뒤로 밀린 판은 21px, 파란 바탕에 바로 놓이는 구역 제목과 창 제목은 24px, 부모 윗줄 제목은 23px.
- **Title** (Pretendard 800, 18px, 1.25): 쿠폰 이름, 말풍선, 부모 카드 제목. 목표 이름은 21px.
- **Body** (Pretendard, 18px, 1.45): 아이 화면 기본 글자. 스티커 아래 이름표와 파란 바탕 안내문은 16px 굵은 글씨(700~800)다.
- **Body, parent** (Pretendard, 16px, 1.45): 부모 영역 기본 글자. 목록 항목은 700, 설명은 15px, 시각·표 머리는 13~14px.
- **Label** (Pretendard 700, 14px): 입력 칸 이름표, 부모 기록의 묶음 이름. 대문자·자간 벌리기 없음.
- **숫자**: 별 수와 값은 제목 글꼴로 크게(배지 32px, 쿠폰 값 26px, 숫자 조절 28px). 바뀌는 숫자에는 모두 `font-variant-numeric: tabular-nums`.

### Named Rules
**제목 받침 규칙.** 파란 바탕 위 제목 글자에만 번지지 않는 남색 받침을 단다(`text-shadow: 0 4px 0 var(--navy)`, 32px 이하 제목은 `0 3px 0`). 이것은 제목 글자를 쓰는 방법이지 깊이 체계가 아니다. 흰 판 안의 제목, 본문, 버튼, 상자에는 쓰지 않는다.

**두 말씨 규칙.** 아이 화면은 제목마다 Bagel Fat One, 본문 18px이다. 부모 영역은 본문·카드 제목·목록이 모두 Pretendard이고, 제목 글꼴은 윗줄 제목 한 줄, 창 제목, 숫자 조절기의 숫자에만 남는다.

**줄바꿈 규칙.** 한국어는 낱말 단위로 줄을 바꾼다(`word-break: keep-all`). 제목과 이름표에는 `text-wrap: balance`를 써서 한 글자만 떨어지지 않게 한다.

## Layout

휴대폰 한 손 화면이 기준이다. 아이 화면, 부모 영역, 처음 여는 안내 모두 최대 480px 한 줄이고 넓은 화면에서는 가운데에 놓이며 양옆은 그 영역의 바탕색으로 채워진다. 화면 폭에 따른 배치 전환은 없고, 맨 위 제목 크기만 폭을 따라 변한다.

- **아이 화면**: 좌우 여백 14px, 구역 사이 16px. 머리(제목 + 별 배지 98px) → 파트너와 말풍선 → 판 순서다. 파트너 스티커(150px)는 위아래 음수 여백으로 첫 판 위에 걸쳐 놓인다. 맨 아래 124px은 떠 있는 메뉴 자리로 비운다.
- **판 안 칸**: 3열 격자, 간격 세로 12px / 가로 8px. 지금 시간대의 판은 칸 높이 104px, 뒤로 밀린 판은 86px이고 제목도 작아진다. 크기 차이로 '지금 할 일'을 앞세운다.
- **부모 영역**: 붙어 있는 남색 윗줄, 본문 좌우 14px, 카드 사이 14px, 카드 안 14px 16px. 목록 줄은 최소 56px이고 줄 사이는 1px 선. 맨 아래에 붙은 4칸 메뉴.
- **누르는 곳**: 아이 화면 56px 이상(메뉴 단추 56px, 칸 86~104px, 쿠폰 84px, 큰 버튼 64px). 부모 영역 44px 이상(기본 버튼·입력 칸 52px, 작은 버튼·조각 44px).
- **안전 영역**: 아래 고정 요소는 모두 `env(safe-area-inset-bottom)`만큼 띄운다.

### Named Rules
**메뉴 흐림막 규칙.** 아이 화면의 떠 있는 메뉴 뒤에는 바탕색으로 차오르는 흐림막(`.kid-tabs-fade`, 높이 118px, 투명 → `blue` 42% 지점)을 둔다. 메뉴 둘레로 판과 스티커가 비쳐 보이면 안 된다.

## Elevation & Depth

깊이는 한 가지다. 아래로만 떨어지는 부드러운 남색 그림자(`rgba(11, 25, 66, …)`)로, 파란 바탕 위에 물건이 붙어 있거나 떠 있음을 나타낸다. 부모 영역은 평평하다. 카드는 그림자 없이 1px 안쪽 선으로만 구분하고, 그림자는 알림과 긍정 버튼에만 남는다.

### Shadow Vocabulary
- **판** (`box-shadow: 0 10px 24px rgba(11, 25, 66, 0.28)`, `--shadow-board`): 파란 바탕 위의 흰 판.
- **스티커** (`filter: drop-shadow(...)`): 흰 테두리 여덟 겹과 그림자 `0 (테두리×1.2) (테두리×1.1) rgba(11, 25, 66, 0.28)`. 테두리 두께는 그림 크기의 3.4%, 최소 2.5px.
- **쿠폰** (`filter: drop-shadow(0 6px 7px rgba(11, 25, 66, 0.26))`): 뜯는 자리가 파인 모양을 따라가도록 `box-shadow`가 아니라 `drop-shadow`.
- **떠 있는 것** (`0 10px 22px rgba(11, 25, 66, 0.4)` 메뉴, `0 8px 20px rgba(11, 25, 66, 0.35)` 알림): 화면 위에 고정된 것.
- **작은 것** (`0 6px 12px rgba(11, 25, 66, 0.22~0.3)` 말풍선·별 배지, `0 4px 8px rgba(11, 25, 66, 0.22)` 노란 버튼, `drop-shadow(0 2px 1px rgba(11, 25, 66, 0.25))` 별 스티커).

### Named Rules
**그림자 하나 규칙.** 그림자는 모두 같은 남색, 옆으로 밀리지 않고 아래로만, 항상 번진다. 번지지 않는 딱딱한 그림자를 상자·버튼·카드에 쓰지 않는다. 딱딱한 받침은 파란 바탕 위 제목 글자에만 있다(제목 받침 규칙).

**판 위에 판 없음 규칙.** 흰 판 안에 그림자 있는 상자를 다시 넣지 않는다. 판 안에서는 옅은 파랑 면(`tint`)과 점선으로만 나눈다.

## Shapes

모서리는 모두 넉넉하게 둥글고, 큰 것일수록 더 둥글다: 입력 칸 14px, 버튼·선택 조각·알림 16px, 쿠폰·말풍선 18px, 칸·부모 카드 20px, 판과 올라오는 창 26px. 알약 모양(99px)은 점수, 꼬리표, 지금 단계 표시에 쓴다. 원은 별 배지, 졸업 메달, 기록 점에 쓴다.

선은 세 가지뿐이다. 빈 자리를 뜻하는 **3px 점선**(`line`), 입력·테두리 버튼의 **2px 실선**(`line`), 부모 목록의 **1px 실선**(`line-soft`). 고른 것은 노란 면에 남색 3px 안쪽 선을 두른다.

### Named Rules
**스티커 규칙.** 포켓몬 그림과 알은 오려 낸 스티커로 놓는다. 흰 테두리는 그림 크기에 비례하고(`--edge` = 크기 × 0.034, 최소 2.5px; 150px 그림에 약 5px), 테두리는 가로세로와 대각선 여덟 방향으로 넓혀 큰 스티커에서도 둥글다. 판에 붙인 스티커와 주인공 스티커는 3~7도 비뚤다(습관 스티커는 id로 정해져 늘 같은 각도, 파트너 -6도, 내 친구 -4도, 축하 -5도). 사각 틀에 가두거나 원으로 자르지 않는다.

**빈 자리 규칙.** 아직 붙이지 않은 자리는 3px 점선 칸에 그 포켓몬의 실루엣(`brightness(0)`, 불투명도 0.13)을 둔다. 회색 채움이나 자물쇠로 막지 않는다. 쉬는 날은 점선 대신 옅은 실선 칸에 달 그림과 '쉬는 날' 글자를 함께 둔다.

**손으로 붙인 각도 규칙.** 기울기는 붙이는 물건에만 준다: 스티커 3~7도, 별 배지 8도, 별 스티커 -9도/7도 번갈아, 쿠폰 ±0.9도, '내 목표' 꼬리표 -4도. 판, 버튼, 글 상자, 부모 영역의 어떤 것도 기울이지 않는다.

## Components

### Buttons
- **모양:** 높이 52px, 모서리 16px, Pretendard 800 17px. 작은 버튼은 44px / 13px / 15px. 큰 버튼은 64px / 22px, 제목 글꼴 26px(축하 화면의 '와!').
- **노란 버튼:** `yellow` 바탕에 `navy` 글자, 부드러운 그림자. 아이 화면과 처음 여는 안내의 주 버튼, 부모 영역에서는 '졸업장 주기' 같은 기쁜 일에만.
- **남색 버튼:** `navy` 바탕에 흰 글자, 그림자 없음. 부모 영역의 주 버튼.
- **테두리 버튼:** 흰 바탕에 `line` 2px 안쪽 선. 파란 바탕·남색 바탕 위에서는 반투명 흰 선과 흰 글자.
- **눌렀을 때:** 2px 내려간다(`translate: 0 2px`, 0.12s). 끈 상태는 불투명도 0.45.
- **되돌릴 수 없는 버튼:** 테두리 버튼을 한 번 누르면 남색으로 바뀌며 다시 묻고, 4초 안에 한 번 더 눌러야 실행된다. 빨간 버튼은 없다.
- **초점:** 3px `navy` 테두리, 2px 띄움. 파란·남색 바탕 위에서는 `yellow`.

### Chips
- **선택 조각:** `#dfe6f7` 받침 안에 44px 조각, 켜진 것은 `navy` 바탕 흰 글자.
- **고르는 알약:** 흰 바탕 1px 선의 44px 알약, 켜진 것은 `navy`.
- **점수 알약:** 칭찬은 `yellow-soft` 바탕에 별과 `+2`, 벌점은 `#e6ebf7` 바탕에 `ink-2` 별(부모 영역에만).

### Cards / Containers
- **판(아이):** 흰색, 모서리 26px, 안쪽 18px 14px 16px, 판 그림자. 제목은 Headline. 오른쪽 위에 `3 / 5` 개수(`blue-text`, 17px 800).
- **카드(부모):** 흰색, 모서리 20px, 안쪽 14px 16px, 그림자 없이 `line-soft` 1px 안쪽 선. 챙길 것이 있는 카드는 `yellow-soft` 바탕에 `yellow` 2px 선.
- **올라오는 창:** 아래에서 올라오는 흰 창, 위쪽 모서리만 26px, 뒤는 남색 55% 막. 제목은 24px 제목 글꼴, 닫기 44px.

### Inputs / Fields
- **모양:** 높이 52px, `line` 2px 선, 모서리 14px, Pretendard 600 17px.
- **초점:** 선이 `navy`로 바뀐다(번짐 없음).
- **오류:** `navy` 선과 `yellow-soft` 바탕, 아래에 같은 바탕의 굵은 글.
- **큰 입력(이름·비밀번호):** 64px, 24px 800, 가운데 맞춤. 비밀번호는 자간 0.5em.
- **숫자 조절:** 52px 옅은 파랑 단추 둘 사이에 제목 글꼴 28px 숫자.

### Navigation
- **아이 메뉴:** 화면 아래 14px 위에 떠 있는 남색 판(높이 68px, 모서리 24px). 단추는 56px, 제목 글꼴 20px, 꺼진 글자 `#a9b9e6`, 켜진 단추는 `yellow` 바탕 `navy` 글자. 오른쪽 끝에 얇은 선으로 나눈 '엄마 아빠' 문(자물쇠 그림 + 12px 글자). 뒤에는 흐림막.
- **부모 윗줄:** 붙어 있는 `navy` 줄. 왼쪽에 제목, 노란 알약의 모은 별, '아이 화면으로' 버튼.
- **부모 메뉴:** 아래에 붙은 흰 줄, 4칸. 그림 기호 + 12px 800 글자, 켜진 칸은 기호 뒤에 노란 알약(56×30px).

### 습관 칸 (Signature)
3열 격자의 한 칸 전체가 단추다. 하기 전에는 점선 칸에 실루엣, 누르면 칸이 `tint`로 채워지고 스티커가 위에서 '탁' 붙는다(`slap` 0.42s, 1.5배에서 제자리로). 다시 누르면 떼어진다. 길게 누르면(0.55초) '오늘은 쉬기' 창이 열린다. 이름표는 칸 아래 16px 800, 가운데 맞춤.

### 별 배지와 별 세기 (Signature)
- **별 배지:** 98px 노란 원, 흰 5px 테두리, 8도 기울임. 제목 글꼴 숫자와 '모은 별'. 수가 바뀌면 한 번 부푼다(`bump` 0.45s).
- **별 세기(`.tally`):** 목표까지의 진행을 별 스티커 줄로 센다. 모은 별은 노랗게 채우고 번갈아 기울이며, 남은 자리는 점선 별이다. 열 칸까지만 그리고, 아래에 '별 50개 가운데 45개 모았어요.' 한 문장을 둔다.
- **자라 온 길:** 단계마다 작은 스티커를 한 줄로 놓고, 아직 오지 않은 단계는 실루엣, 지금 단계의 이름에 노란 알약. 아래에 '칭찬 별 88개를 더 받으면 자라요.' 한 문장.

### 보상 쿠폰 (Signature)
흰 쿠폰(`.ticket` / `.reward`, 최소 84px, 모서리 18px). 오른쪽 88px이 값 꼬리표이고, 경계에 위아래 반지름 9px 홈과 세로 점선이 있다. 왼쪽부터 그림 받침(48px, 모서리 16px), 이름, 값(별 + 제목 글꼴 26px). 쿠폰은 번갈아 ±0.9도 기울어 있다. 목표로 고르면 꼬리표와 그림 받침이 노랗게 바뀌고 왼쪽 위에 남색 '내 목표' 꼬리표가 붙는다. 쿠폰은 파란 바탕에 바로 놓는다.

### 파트너와 말풍선 (Signature)
파트너 스티커(150px) 오른쪽에 흰 말풍선(모서리 18px, 18px 800, 왼쪽에 꼬리). 습관을 붙이면 파트너가 한 번 뛴다(`hop` 0.5s).

### 알림
아래에서 올라오는 남색 띠(최소 52px, 모서리 16px). 별이 생긴 알림은 앞에 노란 별. 되돌릴 수 있는 일에는 노란 글자의 '실행 취소'. 오류 알림은 흰 바탕에 남색 3px 선이다.

### 말씨
- 화면의 안내 글은 짧은 존댓말이다("했어요", "곧 받을 거예요", "별 5개 더 모으면 돼요.").
- 알에서 깨어난 파트너의 말풍선만 친구 말투다("스티커 3개 붙였어!", "먼저 양치하기부터 해 볼까?"). 알일 때의 말풍선은 존댓말이다.
- 아이 화면에는 벌점 내역과 이유, '실패'·'벌' 같은 낱말이 나오지 않는다. 별 수만 바뀐다.

### 그림 자산
- 포켓몬 그림은 PokeAPI sprites 저장소의 공식 그림 주소를 그대로 불러온다(`src/lib/pokemon.ts`의 `artUrl`). 공개 저장소이므로 그림 파일을 저장소에 넣지 않는다. 불러오지 못하면 한 번 다시 받고, 그래도 안 되면 옅은 파랑 원에 이름 첫 글자를 둔다.
- 알은 `src/ui.tsx`에 직접 그린 SVG다(크림색 몸에 노랑·파랑 무늬). 포켓몬 그림이 아니므로 저장소에 둔다.
- 그 밖의 그림 기호는 lucide 선 그림(굵기 2.2 안팎)이고, 별만 속을 채운다.

## Do's and Don'ts

### Do:
- **Do** 아이 화면은 `blue` 바탕에 흰 판, 부모 영역은 `ground-p` 바탕에 `navy` 윗줄로 만든다. 두 영역은 색·모서리·별 표시를 공유한다.
- **Do** 포켓몬 그림은 `sticker` 상태로 놓는다: 크기에 비례한 흰 테두리, 부드러운 그림자, 판 위와 주인공 자리에서는 3~7도 기울임.
- **Do** 빈 자리는 3px 점선 칸과 옅은 실루엣으로 보여 준다.
- **Do** 노랑은 별, 지금 고른 것, 한 화면의 한 가지 긍정 버튼에만 쓴다.
- **Do** 아이 화면의 진행은 별 스티커 세기(`.tally`)나 단계 줄에 한 문장을 붙여 보여 준다.
- **Do** 아이 화면의 보상은 홈과 값 꼬리표가 있는 쿠폰으로 파란 바탕에 바로 놓는다.
- **Do** 아이 화면의 떠 있는 메뉴 뒤에 바탕색 흐림막(`.kid-tabs-fade`)을 둔다.
- **Do** 파란 바탕 위 제목 글자에만 남색 받침(`0 3~4px 0`)을 단다.
- **Do** 아이 화면은 본문 18px 이상·누르는 곳 56px 이상, 부모 영역은 누르는 곳 44px 이상으로 만든다.
- **Do** 안내 글은 짧은 존댓말로, 깨어난 파트너의 말풍선만 친구 말투로 쓴다.
- **Do** 상태는 색과 함께 글자나 모양으로도 전한다(쉬는 날의 달 그림과 글자, 기록 점의 범례, 취소의 줄 긋기).
- **Do** 움직임은 `--ease-out`(`cubic-bezier(0.16, 1, 0.3, 1)`)으로 0.12~0.8초 안에 끝내고, 움직임 줄이기 설정에서는 모두 끈다.
- **Do** 포켓몬 그림은 PokeAPI 주소로 불러오고, 알은 `src/ui.tsx`의 SVG를 쓴다.

### Don't:
- **Don't** UI 색으로 빨강·초록을 쓰지 않는다. 오류·벌점·취소도 남색, 옅은 노랑, 줄 긋기로 나타낸다.
- **Don't** 아이 화면에 진행 막대, 백분율, 연속 기록을 두지 않는다. 연속 기록은 부모 기록에만 있다.
- **Don't** 아이 화면에 벌점 내역이나 이유를 보여 주지 않는다. 부모 영역의 알림이 아이 화면으로 따라오게 하지 않는다.
- **Don't** 흰 판 안에 그림자 있는 상자를 다시 넣지 않는다. 보상을 판 속 카드로 만들지 않는다.
- **Don't** 번지지 않는 딱딱한 그림자를 상자·버튼·카드에 쓰지 않는다. 받침은 파란 바탕 위 제목 글자의 것이다.
- **Don't** 판, 버튼, 글 상자, 부모 영역의 것을 기울이지 않는다.
- **Don't** 포켓몬 그림을 사각 틀이나 원으로 자르지 않는다. 그림 파일을 저장소에 넣지 않는다.
- **Don't** 어두운 모드, 소리, 번쩍이는 효과, 재촉하는 문구를 넣지 않는다.
- **Don't** 흐린 파스텔로 물을 빼거나 회색 관리 도구처럼 만들지 않는다. 바탕은 선명한 `blue`, 글자는 `navy`다.
- **Don't** 흰 바탕 위 글자에 `blue`나 `yellow`를 쓰지 않는다. 파란 글자는 `blue-text`, 별 그림은 `yellow-deep`이다.
