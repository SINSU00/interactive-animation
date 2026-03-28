# 인터랙티브 애니메이션

마우스/터치에 반응하는 시각적으로 화려한 인터랙티브 웹 페이지.
6가지 효과 모드와 미니게임을 제공하며, 순수 HTML/CSS/JS(외부 라이브러리 없음)로 구현되었습니다.

## 실행 방법

`index.html` 을 브라우저에서 바로 열면 됩니다. 별도 서버나 설치가 필요 없습니다.

---

## 기능 모드

| 키 | 모드 | 설명 |
|----|------|------|
| `1` | ✨ 파티클 | 마우스를 따라다니는 글로우 입자 + 클릭 시 폭발 |
| `2` | 🎆 불꽃놀이 | 클릭하면 로켓 발사 → 3종 폭발 패턴 / 자동 발사 |
| `3` | 〰️ 파동 | 클릭 지점에서 동심원 파동, 여러 파동 겹침 |
| `4` | 🎨 드로잉 | 드래그로 빛나는 선 그리기, 4초 후 잔상 사라짐 |
| `5` | 🏜️ 모래 | 클릭/드래그로 모래 생성, 중력으로 바닥에 쌓임 |
| `6` | ⭐ 별 잡기 | 사라지기 전에 별 클릭 — 콤보/레벨/목숨 시스템 |

하단 버튼 또는 키보드 `1`~`6` 으로 모드 전환.

---

## 파일 구조

```
interactive-animation/
├── index.html                   # 메인 HTML, Canvas + UI 요소
├── css/
│   └── style.css                # 전체 스타일 + 모바일 미디어쿼리
└── js/
    ├── main.js                  # 진입점: 모드 관리, 이벤트 연결
    ├── core/
    │   ├── engine.js            # requestAnimationFrame 게임 루프
    │   ├── event-bus.js         # 마우스/터치 이벤트 통합
    │   └── object-pool.js       # 파티클 객체 재사용 풀
    ├── effects/
    │   ├── background.js        # 동적 배경 그라데이션
    │   ├── particles.js         # 파티클 효과
    │   ├── fireworks.js         # 불꽃놀이 효과
    │   ├── ripple.js            # 파동/물결 효과
    │   ├── drawing.js           # 드로잉 모드
    │   └── sand.js              # 중력 모래 시뮬레이션
    └── game/
        └── star-catcher.js      # 미니게임: 별 잡기
```

---

## 전체 아키텍처 개요

```
index.html
    │
    ├── <canvas>  ← 모든 애니메이션이 여기에 그려짐
    └── UI DOM    ← 게임 점수/버튼 등 HTML 요소
          │
          ▼
       main.js  (모드 전환 컨트롤러)
          │
    ┌─────┴──────────────────────┐
    ▼                            ▼
Engine (게임 루프)          EventBus (입력 관리)
    │                            │
    └────── currentEffect ←──────┘
                 │
        [효과/게임 모듈 중 하나]
          particles / fireworks / ripple
          drawing / sand / star-catcher
                 │
                 ▼
          BackgroundEffect (공유 배경)
```

**모드 전환 흐름**: 버튼 클릭 → `main.js:setMode()` → 이전 효과 `destroy()` → `eventBus.clearAll()` → 새 효과 인스턴스 생성 → `engine.setEffect()`

---

## 주요 모듈 역할

### core/engine.js
`requestAnimationFrame` 기반 게임 루프. 매 프레임 `clear → update → draw` 순서로 실행.
`devicePixelRatio`를 반영해 레티나 디스플레이에서도 선명하게 표시.

### core/event-bus.js
`mousemove`, `click`, `mousedown` 등 마우스 이벤트와 `touchstart`, `touchmove` 등 터치 이벤트를 동일한 `(x, y)` 인터페이스로 통합.
모드 전환 시 `clearAll()`로 이전 핸들러를 한번에 제거.

### core/object-pool.js
파티클처럼 생성/소멸이 잦은 객체를 재사용해 가비지 컬렉션 부담을 줄임.
`get()` → 사용 → `release()` 또는 `releaseExpired()` 로 만료된 객체를 일괄 반환.

### effects/background.js
마우스 위치와 시간을 기반으로 HSL 방사형 그라데이션 배경을 그림.
색조가 3° 이상 변할 때만 그래디언트 객체를 재생성해 성능 절약(캐싱).

### effects/particles.js
3가지 서브모드로 동작:
- **트레일**: 마우스 이동 경로에 입자 생성
- **폭발**: 클릭 시 360° 방향으로 80개 입자 방사
- **오로라**: 화면 전체에 느리게 떠다니는 대형 반투명 입자

꼬리 잔상은 `trail[]` 배열로 이전 위치를 추적. `shadowBlur`는 루프 밖에서 한 번만 설정해 GPU 부하 최소화.

### effects/fireworks.js
발사 → 상승 → 폭발 3단계 애니메이션. 폭발 타입 3종(구형/별형/나선형)을 랜덤 선택.
자동 발사 타이머로 가만히 두면 알아서 계속 터짐.

### effects/ripple.js
클릭마다 `Ripple` 객체를 생성하고 반지름을 매 프레임 확장.
80ms 지연으로 두 번째 파동을 추가해 겹침 효과를 만듦.

### effects/drawing.js
드래그한 좌표를 `points[]` 배열에 타임스탬프와 함께 저장.
`(현재시간 - 생성시간) / fadeTime` 으로 투명도를 계산해 서서히 사라지는 잔상 구현.

### effects/sand.js
화면을 8×8px 격자로 나눈 셀 기반 시뮬레이션.
매 프레임 아래→위 순서로 순회하며 "아래 비면 내려가고, 막히면 좌/우 하단 이동, 둘 다 막히면 정지" 규칙 적용.
`fillStyle` 문자열을 모래 생성 시 1회 계산해 draw 루프에서 재계산 비용 제거.

### game/star-catcher.js
화면에 랜덤 위치로 별이 등장하고 수명이 다하기 전에 클릭해야 함.
**점수 = 기본점수 × 콤보배율 × 속도보너스** 공식으로 빠르게 클릭할수록 더 많은 점수.
레벨이 높아질수록 별이 작아지고 수명이 짧아짐. 별을 놓치면 목숨 감소, 0이 되면 게임 오버.

---

## 핵심 알고리즘

### 선형 보간 (Lerp) — 부드러운 추적
```js
// 현재값을 목표값 쪽으로 매 프레임 5%씩 당김 → 부드러운 이동
mouseX += (targetX - mouseX) * 0.05;
```

### ObjectPool — 객체 재사용
```
get()  → pool에서 꺼냄 (없으면 new)  → active에 추가
release() → active에서 제거 → pool에 반환 (재사용 대기)
```

### 모래 낙하 규칙
```
아래 비어있음?  → 내려감
아래 막혀있음?  → 좌하단 또는 우하단 이동
모두 막혀있음?  → 정지 (쌓임)
```

### 별 잡기 점수 공식
```
earned = basePoints × (1 + combo × 0.1) × (1 + remainingRatio)
```

---

## 데이터 흐름

```
사용자 입력 (마우스/터치)
        │
        ▼
   EventBus
        │  on('move') / on('click') / on('drag')
        ▼
  Effect 모듈 (내부 상태 업데이트)
        │
        ▼
  Engine._loop()
        │
        ├── effect.update(delta)   ← 물리/수명 계산
        └── effect.draw(ctx, w, h) ← Canvas에 그리기
```

---

## 성능 최적화 포인트

| 기법 | 적용 위치 | 효과 |
|------|---------|------|
| ObjectPool | particles, fireworks, game | GC 중단 방지 |
| shadowBlur 루프 외부 설정 | particles, fireworks | GPU 재계산 횟수 감소 |
| 그래디언트 캐싱 | background | 매 프레임 객체 생성 방지 |
| fillStyle 사전 계산 | sand | 문자열 생성 비용 제거 |
| 셀 크기 8px | sand | 순회 셀 수 44% 감소 |
| delta time 기반 루프 | engine | 프레임율 독립적 애니메이션 |

---

## 모바일 지원

- `touchstart` / `touchmove` / `touchend` 이벤트를 마우스 이벤트와 동일하게 처리
- `devicePixelRatio` 적용으로 레티나/고해상도 디스플레이 대응
- CSS `@media (max-width: 768px)` 로 UI 크기 자동 조정
- `touch-action: none` / `e.preventDefault()` 로 스크롤 방지

---

## 기술 스택

| 항목 | 내용 |
|------|------|
| 언어 | HTML5, CSS3, Vanilla JavaScript (ES6+) |
| 렌더링 | Canvas 2D API |
| 외부 라이브러리 | **없음** |
| 브라우저 지원 | Chrome, Firefox, Safari, Edge (모던 브라우저) |
