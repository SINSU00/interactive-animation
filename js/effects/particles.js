/**
 * particles.js
 * 화려한 파티클 효과
 * 마우스를 따라다니는 반짝이는 입자들 + 클릭 시 폭발 + 오로라 모드
 */

class ParticlesEffect {
  constructor(eventBus) {
    // 파티클 객체 재사용 풀
    this.pool = new ObjectPool(() => this._createParticle(), 500);

    // 배경 효과 (파티클 효과의 배경으로 사용)
    this.bg = new BackgroundEffect(eventBus);

    // 현재 마우스 위치
    this.mouseX = window.innerWidth / 2;
    this.mouseY = window.innerHeight / 2;

    // 오로라 파티클: 화면 전체에 떠다니는 대형 입자
    this.auroraParticles = this._initAurora();

    // 파티클 생성 타이머 (너무 많이 만들지 않도록 조절)
    this._spawnTimer = 0;

    // 전역 색상 오프셋 (무지개 순환)
    this.hueOffset = 0;

    // 이벤트 등록
    eventBus.on('move', (x, y) => {
      this.mouseX = x;
      this.mouseY = y;
    });

    // 클릭 시 폭발 파티클
    eventBus.on('click', (x, y) => this._explode(x, y));
  }

  /**
   * 오로라 파티클 초기화 (화면에 떠다니는 큰 입자들)
   */
  _initAurora() {
    const aurora = [];
    for (let i = 0; i < 10; i++) {
      aurora.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        radius: 60 + Math.random() * 120,
        hue: Math.random() * 360,
        alpha: 0.03 + Math.random() * 0.04,
      });
    }
    return aurora;
  }

  /**
   * 파티클 객체의 기본 구조 정의
   */
  _createParticle() {
    return {
      x: 0, y: 0,
      vx: 0, vy: 0,
      life: 0,         // 남은 수명 (1 → 0)
      size: 0,
      hue: 0,
      shape: 'circle', // 'circle' | 'star' | 'diamond'
      trail: [],       // 꼬리 잔상 좌표 배열
      glow: 0,         // 발광 강도
      gravity: 0,      // 중력 영향 여부
    };
  }

  /**
   * 마우스 트레일 파티클 생성
   */
  _spawnTrail(x, y) {
    const p = this.pool.get();
    p.x = x + (Math.random() - 0.5) * 10;
    p.y = y + (Math.random() - 0.5) * 10;
    p.vx = (Math.random() - 0.5) * 1.5;
    p.vy = (Math.random() - 0.5) * 1.5 - 0.5;
    p.life = 1;
    p.size = 2 + Math.random() * 4;
    p.hue = (this.hueOffset + Math.random() * 60) % 360;
    p.shape = Math.random() < 0.3 ? 'star' : (Math.random() < 0.5 ? 'diamond' : 'circle');
    p.trail = [];
    p.glow = 0.6 + Math.random() * 0.4;
    p.gravity = 0.02;
  }

  /**
   * 클릭 시 360° 방향으로 폭발 파티클 생성
   */
  _explode(x, y) {
    const count = 80;
    for (let i = 0; i < count; i++) {
      const p = this.pool.get();
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const speed = 2 + Math.random() * 6;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 1;
      p.size = 3 + Math.random() * 5;
      p.hue = (this.hueOffset + i * 4.5) % 360;
      p.shape = Math.random() < 0.4 ? 'star' : 'circle';
      p.trail = [];
      p.glow = 0.8 + Math.random() * 0.2;
      p.gravity = 0.08 + Math.random() * 0.05;
    }
  }

  onResize(w, h) {
    if (this.bg) this.bg.onResize(w, h);
  }

  update(delta, timestamp) {
    // 배경 업데이트
    this.bg.update(delta);

    // 전역 색상 오프셋 순환 (무지개 효과)
    this.hueOffset = (this.hueOffset + delta * 0.05) % 360;

    // 오로라 파티클 이동 (화면 경계에서 반사)
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.auroraParticles.forEach(a => {
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < 0 || a.x > w) a.vx *= -1;
      if (a.y < 0 || a.y > h) a.vy *= -1;
      a.hue = (a.hue + 0.3) % 360;
    });

    // 마우스 트레일 파티클 생성 (초당 약 50개)
    this._spawnTimer += delta;
    if (this._spawnTimer > 40) {
      this._spawnTimer = 0;
      for (let i = 0; i < 2; i++) {
        this._spawnTrail(this.mouseX, this.mouseY);
      }
    }

    // 활성 파티클 업데이트
    this.pool.releaseExpired((p) => {
      // 꼬리 잔상 저장 (최대 5개 이전 위치)
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 5) p.trail.shift();

      // 위치 이동
      p.x += p.vx;
      p.y += p.vy;

      // 중력 적용
      p.vy += p.gravity;

      // 속도 감쇠 (공기 저항)
      p.vx *= 0.97;
      p.vy *= 0.97;

      // 수명 감소
      p.life -= delta * 0.001;

      // 수명이 다하면 만료 처리
      return p.life <= 0;
    });
  }

  draw(ctx, w, h) {
    // 배경 그리기
    this.bg.draw(ctx, w, h);

    // ── 오로라 파티클 그리기 ──
    this.auroraParticles.forEach(a => {
      const grad = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.radius);
      grad.addColorStop(0, `hsla(${a.hue}, 100%, 70%, ${a.alpha})`);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // ── 꼬리 잔상 그리기 (shadowBlur 없이 — 성능 절약) ──
    this.pool.active.forEach(p => {
      const alpha = p.life;
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        const trailAlpha = (i / p.trail.length) * alpha * 0.35;
        const trailSize = p.size * (i / p.trail.length) * 0.55;
        if (trailSize < 0.3) continue;
        ctx.fillStyle = `hsla(${p.hue}, 100%, 75%, ${trailAlpha})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, trailSize, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // ── 메인 파티클 그리기 (shadowBlur 한 번만 설정) ──
    ctx.shadowBlur = 12;
    this.pool.active.forEach(p => {
      const alpha = p.life;
      ctx.shadowColor = `hsla(${p.hue}, 100%, 70%, ${alpha})`;
      ctx.fillStyle = `hsla(${p.hue}, 100%, 75%, ${alpha})`;
      ctx.beginPath();

      if (p.shape === 'star') {
        this._drawStar(ctx, p.x, p.y, p.size);
      } else if (p.shape === 'diamond') {
        this._drawDiamond(ctx, p.x, p.y, p.size);
      } else {
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }

      ctx.fill();
    });

    // 발광 효과 초기화
    ctx.shadowBlur = 0;
  }

  /**
   * 별 모양 그리기
   */
  _drawStar(ctx, x, y, r) {
    const points = 5;
    const inner = r * 0.4;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const radius = i % 2 === 0 ? r : inner;
      if (i === 0) ctx.moveTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
      else ctx.lineTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle));
    }
    ctx.closePath();
  }

  /**
   * 다이아몬드 모양 그리기
   */
  _drawDiamond(ctx, x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  }

  destroy() {
    this.pool.clear();
  }
}
