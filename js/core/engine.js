/**
 * engine.js
 * 애니메이션 게임 루프 관리
 * requestAnimationFrame을 사용해 매 프레임마다 화면을 업데이트함
 */

class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    // 현재 실행 중인 효과 모듈 (IEffect 인터페이스 구현체)
    this.currentEffect = null;

    // 애니메이션 루프 ID (중단 시 사용)
    this._rafId = null;

    // FPS 측정용
    this._lastTime = 0;
    this._fps = 0;
    this._frameCount = 0;
    this._fpsTimer = 0;

    // 디바이스 픽셀 비율 (레티나 디스플레이 대응)
    this.dpr = window.devicePixelRatio || 1;

    // 창 크기가 바뀔 때 캔버스 크기 자동 조정
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  /**
   * 캔버스 크기를 현재 창 크기에 맞춤
   * 레티나 디스플레이에서도 선명하게 보이도록 dpr 적용
   */
  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    // 캔버스 실제 픽셀 크기 (고해상도 대응)
    this.canvas.width = w * this.dpr;
    this.canvas.height = h * this.dpr;

    // CSS 크기는 화면 크기와 동일하게
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';

    // 좌표계 스케일 적용
    this.ctx.scale(this.dpr, this.dpr);

    // 현재 효과에도 리사이즈 알림
    if (this.currentEffect && this.currentEffect.onResize) {
      this.currentEffect.onResize(w, h);
    }
  }

  /**
   * 현재 효과 모듈을 교체
   * @param {object} effect - 효과 모듈 (update/draw 메서드 필요)
   */
  setEffect(effect) {
    // 이전 효과 정리
    if (this.currentEffect && this.currentEffect.destroy) {
      this.currentEffect.destroy();
    }
    this.currentEffect = effect;

    // 새 효과에 현재 화면 크기 알림
    if (effect && effect.onResize) {
      effect.onResize(window.innerWidth, window.innerHeight);
    }
  }

  /**
   * 애니메이션 루프 시작
   */
  start() {
    if (this._rafId) return; // 이미 실행 중이면 무시
    this._loop(0);
  }

  /**
   * 애니메이션 루프 중단
   */
  stop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /**
   * 매 프레임 실행되는 핵심 루프
   * @param {number} timestamp - 브라우저가 전달하는 현재 시간 (ms)
   */
  _loop(timestamp) {
    // 다음 프레임 예약
    this._rafId = requestAnimationFrame((t) => this._loop(t));

    // 이전 프레임과의 시간 차이 계산 (delta time)
    const delta = timestamp - this._lastTime;
    this._lastTime = timestamp;

    // FPS 계산 (1초마다 갱신)
    this._frameCount++;
    this._fpsTimer += delta;
    if (this._fpsTimer >= 1000) {
      this._fps = this._frameCount;
      this._frameCount = 0;
      this._fpsTimer = 0;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;

    // 이전 프레임 지우기
    this.ctx.clearRect(0, 0, w, h);

    // 현재 효과 업데이트 및 그리기
    if (this.currentEffect) {
      this.currentEffect.update(delta, timestamp);
      this.currentEffect.draw(this.ctx, w, h);
    }
  }

  /**
   * 현재 FPS 반환
   */
  getFPS() {
    return this._fps;
  }
}
