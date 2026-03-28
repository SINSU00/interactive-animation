/**
 * main.js
 * 진입점: 모든 모듈을 초기화하고 모드 전환을 관리함
 */

// 모드 이름 → 한국어 레이블 매핑
const MODE_LABELS = {
  particles: '✨ 파티클',
  fireworks: '🎆 불꽃놀이',
  ripple: '〰️ 파동',
  drawing: '🎨 드로잉',
  sand: '🏜️ 모래',
  game: '⭐ 별 잡기',
};

// 전역 인스턴스
let engine, eventBus, currentMode;
let currentEffectInstance = null;

/**
 * 앱 초기화
 */
function init() {
  const canvas = document.getElementById('canvas');

  // 핵심 모듈 생성
  engine = new Engine(canvas);
  eventBus = new EventBus(canvas);

  // 기본 모드: 파티클
  setMode('particles');

  // 게임 루프 시작
  engine.start();

  // 모드 버튼 이벤트 등록
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      setMode(mode);
    });
  });

  // 키보드 단축키 (1~6번 키로 모드 전환)
  document.addEventListener('keydown', (e) => {
    const keyMap = {
      '1': 'particles',
      '2': 'fireworks',
      '3': 'ripple',
      '4': 'drawing',
      '5': 'sand',
      '6': 'game',
    };
    if (keyMap[e.key]) setMode(keyMap[e.key]);
  });

  // 도움말 팝업 버튼
  document.getElementById('help-btn').addEventListener('click', () => {
    document.getElementById('help-popup').classList.toggle('hidden');
  });

  document.getElementById('close-help').addEventListener('click', () => {
    document.getElementById('help-popup').classList.add('hidden');
  });
}

/**
 * 모드 전환 함수
 * @param {string} mode - 전환할 모드 이름
 */
function setMode(mode) {
  if (mode === currentMode) return;

  // 이전 모드 정리
  if (currentEffectInstance && currentEffectInstance.destroy) {
    currentEffectInstance.destroy();
  }

  // 이전 이벤트 핸들러 초기화 (모드마다 새로 등록)
  eventBus.clearAll();

  // 게임 UI 숨기기 (게임 모드가 아닐 때)
  if (mode !== 'game') {
    document.getElementById('game-ui').classList.add('hidden');
    document.getElementById('game-over-screen').classList.add('hidden');
  }

  // 새 효과 인스턴스 생성
  switch (mode) {
    case 'particles':
      currentEffectInstance = new ParticlesEffect(eventBus);
      break;

    case 'fireworks':
      currentEffectInstance = new FireworksEffect(eventBus);
      break;

    case 'ripple':
      currentEffectInstance = new RippleEffect(eventBus);
      break;

    case 'drawing':
      currentEffectInstance = new DrawingEffect(eventBus);
      break;

    case 'sand':
      currentEffectInstance = new SandEffect(eventBus);
      break;

    case 'game':
      currentEffectInstance = new StarCatcherGame(eventBus);
      currentEffectInstance.start();
      break;

    default:
      currentEffectInstance = new ParticlesEffect(eventBus);
  }

  // 엔진에 새 효과 등록
  engine.setEffect(currentEffectInstance);

  // UI 업데이트
  currentMode = mode;
  updateModeUI(mode);
}

/**
 * 모드 버튼 UI 업데이트
 */
function updateModeUI(mode) {
  // 모든 버튼 비활성화
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.remove('active');
  });

  // 선택된 버튼 활성화
  const activeBtn = document.querySelector(`.mode-btn[data-mode="${mode}"]`);
  if (activeBtn) activeBtn.classList.add('active');

  // 모드 레이블 업데이트
  document.getElementById('mode-label').textContent = MODE_LABELS[mode] || mode;
}

// DOM이 완전히 로드된 후 초기화 실행
window.addEventListener('DOMContentLoaded', init);
