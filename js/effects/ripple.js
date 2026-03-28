/**
 * ripple.js
 * 파동 / 물결 효과
 * 클릭 지점에서 동심원 파동이 퍼져 나가는 효과
 */

class RippleEffect {
  constructor(eventBus) {
    // 현재 화면에 있는 파동 목록
    this.ripples = [];

    // 배경 효과
    this.bg = new BackgroundEffect(eventBus);

    // 파동 최대 반지름 (화면 대각선 길이 기준으로 onResize에서 설정)
    this.maxRadius = 600;

    // 시간 누적 (색상 순환)
    this.time = 0;

    // 클릭 시 파동 생성
    eventBus.on('click', (x, y) => this._addRipple(x, y));
  }

  /**
   * 새 파동 추가
   */
  _addRipple(x, y) {
    // 클릭 위치 기반 색조 계산
    const hue = (x / window.innerWidth * 180 + y / window.innerHeight * 180 + this.time * 30) % 360;

    this.ripples.push({
      x,
      y,
      radius: 0,
      maxRadius: this.maxRadius,
      hue,
      opacity: 1,
      speed: 3 + Math.random() * 2,
      lineWidth: 4,
    });

    // 약간 지연된 두 번째 작은 파동 (겹침 효과)
    setTimeout(() => {
      if (this.ripples) {
        this.ripples.push({
          x,
          y,
          radius: 0,
          maxRadius: this.maxRadius * 0.7,
          hue: (hue + 60) % 360,
          opacity: 0.7,
          speed: 4 + Math.random() * 2,
          lineWidth: 2,
        });
      }
    }, 80);
  }

  onResize(w, h) {
    // 화면 대각선 길이를 최대 반지름으로 설정
    this.maxRadius = Math.sqrt(w * w + h * h);
    if (this.bg) this.bg.onResize(w, h);
  }

  update(delta) {
    this.bg.update(delta);
    this.time += delta * 0.001;

    // 파동 업데이트 (뒤에서부터 순회해 splice 오류 방지)
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];

      // 반지름 확장
      r.radius += r.speed;

      // 투명도: 최대 반지름에 비례해 서서히 사라짐
      r.opacity = Math.max(0, 1 - r.radius / r.maxRadius);

      // 선 두께: 두꺼운 데서 시작해 얇아짐
      r.lineWidth = 4 * r.opacity + 0.5;

      // 최대 크기에 도달하면 제거
      if (r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }
  }

  draw(ctx, w, h) {
    this.bg.draw(ctx, w, h);

    // 각 파동 원 그리기
    this.ripples.forEach(r => {
      ctx.save();

      // 발광 효과
      ctx.shadowBlur = 20 * r.opacity;
      ctx.shadowColor = `hsla(${r.hue}, 100%, 70%, ${r.opacity})`;

      ctx.strokeStyle = `hsla(${r.hue}, 100%, 70%, ${r.opacity})`;
      ctx.lineWidth = r.lineWidth;

      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      // 내부 채움: 가운데 희미한 빛
      const innerGrad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.radius);
      innerGrad.addColorStop(0, `hsla(${r.hue}, 100%, 80%, ${r.opacity * 0.05})`);
      innerGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });

    ctx.shadowBlur = 0;
  }

  destroy() {
    this.ripples = [];
  }
}
