/**
 * drawing.js
 * 드로잉 모드
 * 마우스를 드래그하면 빛나는 선이 그려지고, 시간이 지나면 서서히 사라짐
 */

class DrawingEffect {
  constructor(eventBus) {
    // 그려진 획(stroke) 목록
    this.strokes = [];

    // 현재 그리는 중인 획
    this.currentStroke = null;

    // 배경 효과
    this.bg = new BackgroundEffect(eventBus);

    // 색상 오프셋 (무지개 순환)
    this.hueOffset = 0;

    // 잔상 유지 시간 (ms)
    this.fadeTime = 4000;

    // 드래그 이벤트로 선 그리기
    eventBus.on('down', (x, y) => this._startStroke(x, y));
    eventBus.on('drag', (x, y) => this._continueStroke(x, y));
    eventBus.on('up', () => this._endStroke());
  }

  /**
   * 새 획 시작
   */
  _startStroke(x, y) {
    this.currentStroke = {
      points: [{ x, y, time: Date.now() }],
      hue: this.hueOffset,
      width: 3 + Math.random() * 3,
    };
    this.strokes.push(this.currentStroke);
  }

  /**
   * 획에 점 추가 (드래그 중)
   */
  _continueStroke(x, y) {
    if (!this.currentStroke) return;
    this.currentStroke.points.push({ x, y, time: Date.now() });
  }

  /**
   * 획 완성
   */
  _endStroke() {
    this.currentStroke = null;
  }

  update(delta) {
    this.bg.update(delta);

    // 색상 오프셋 순환
    this.hueOffset = (this.hueOffset + delta * 0.05) % 360;

    const now = Date.now();

    // 만료된 획 제거 (모든 점이 사라진 획)
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const s = this.strokes[i];
      // 가장 오래된 점의 나이 확인
      if (s.points.length > 0 && now - s.points[0].time > this.fadeTime) {
        // 오래된 점 제거
        while (s.points.length > 0 && now - s.points[0].time > this.fadeTime) {
          s.points.shift();
        }
      }
      // 점이 없어진 획은 목록에서 제거
      if (s.points.length === 0 && s !== this.currentStroke) {
        this.strokes.splice(i, 1);
      }
    }
  }

  draw(ctx, w, h) {
    this.bg.draw(ctx, w, h);

    const now = Date.now();

    this.strokes.forEach(stroke => {
      if (stroke.points.length < 2) return;

      // 각 세그먼트 그리기
      for (let i = 1; i < stroke.points.length; i++) {
        const prev = stroke.points[i - 1];
        const curr = stroke.points[i];

        // 점의 나이에 따라 투명도 계산 (오래될수록 흐려짐)
        const age = now - curr.time;
        const alpha = Math.max(0, 1 - age / this.fadeTime);

        // 색상은 획의 기본 색조에 세그먼트 인덱스로 변화를 줌
        const hue = (stroke.hue + i * 0.5) % 360;

        ctx.save();

        // 발광 효과
        ctx.shadowBlur = 12;
        ctx.shadowColor = `hsla(${hue}, 100%, 70%, ${alpha})`;

        ctx.strokeStyle = `hsla(${hue}, 100%, 75%, ${alpha})`;
        ctx.lineWidth = stroke.width * alpha + 0.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();

        ctx.restore();
      }
    });

    ctx.shadowBlur = 0;
  }

  destroy() {
    this.strokes = [];
    this.currentStroke = null;
  }
}
