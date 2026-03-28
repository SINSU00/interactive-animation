/**
 * background.js
 * 동적 배경 색상 효과
 * 마우스 위치와 시간에 따라 배경 그라데이션이 부드럽게 변함
 */

class BackgroundEffect {
  constructor(eventBus) {
    // 현재 마우스 위치 (화면 중앙으로 초기화)
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;

    // 부드럽게 이동하는 목표 위치 (lerp 보간 대상)
    this.targetX = this.mouseX;
    this.targetY = this.mouseY;

    // 시간 누적값 (자동 색상 순환에 사용)
    this.time = 0;

    // 화면 크기
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // 그래디언트 캐시 (값이 크게 바뀔 때만 재생성)
    this._cachedGrad = null;
    this._lastHue1 = -999;
    this._lastHue2 = -999;

    // 마우스 이동 이벤트 등록
    eventBus.on('move', (x, y) => {
      this.targetX = x;
      this.targetY = y;
    });
  }

  onResize(w, h) {
    this.width = w;
    this.height = h;
  }

  /**
   * 매 프레임 상태 업데이트
   * @param {number} delta - 이전 프레임과의 시간 차이 (ms)
   */
  update(delta) {
    // 시간 누적 (색상 자동 순환 속도 조절)
    this.time += delta * 0.0004;

    // 마우스 위치를 부드럽게 따라감 (선형 보간, lerp)
    // 0.05 = 보간 속도 (낮을수록 느리게 따라감)
    this.mouseX += (this.targetX - this.mouseX) * 0.05;
    this.mouseY += (this.targetY - this.mouseY) * 0.05;
  }

  /**
   * 배경 그라데이션 그리기
   * 색조가 3도 이상 바뀔 때만 그래디언트 객체를 새로 만들어 성능 절약
   */
  draw(ctx, w, h) {
    const hue1 = Math.round((this.mouseX / w * 360 + this.time * 50) % 360);
    const hue2 = Math.round((this.mouseY / h * 360 + this.time * 30 + 120) % 360);

    // 색조 변화가 3도 이상일 때만 그래디언트 재생성
    if (!this._cachedGrad
        || Math.abs(hue1 - this._lastHue1) > 3
        || Math.abs(hue2 - this._lastHue2) > 3) {
      const grad = ctx.createRadialGradient(
        this.mouseX, this.mouseY, 0,
        w / 2, h / 2, Math.max(w, h) * 0.8
      );
      grad.addColorStop(0, `hsl(${hue1}, 70%, 15%)`);
      grad.addColorStop(0.5, `hsl(${(hue1 + hue2) / 2}, 60%, 8%)`);
      grad.addColorStop(1, `hsl(${hue2}, 80%, 4%)`);
      this._cachedGrad = grad;
      this._lastHue1 = hue1;
      this._lastHue2 = hue2;
    }

    ctx.fillStyle = this._cachedGrad;
    ctx.fillRect(0, 0, w, h);
  }

  destroy() {}
}
