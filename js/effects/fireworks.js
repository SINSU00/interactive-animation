/**
 * fireworks.js
 * 불꽃놀이 / 폭죽 효과
 * 클릭하면 발사체가 올라가다 폭발, 자동 발사 모드도 지원
 */

class FireworksEffect {
  constructor(eventBus) {
    // 발사 중인 로켓 목록
    this.rockets = [];

    // 폭발 파티클 풀
    this.pool = new ObjectPool(() => this._createSpark(), 600);

    // 배경 효과
    this.bg = new BackgroundEffect(eventBus);

    // 자동 발사 타이머
    this._autoTimer = 0;
    this._autoInterval = 1200; // ms 간격

    // 화면 크기
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // 클릭 시 발사
    eventBus.on('click', (x, y) => this._launch(x, y));
  }

  /**
   * 불꽃 파티클 기본 구조
   */
  _createSpark() {
    return {
      x: 0, y: 0,
      vx: 0, vy: 0,
      life: 0,
      size: 0,
      hue: 0,
      saturation: 100,
      brightness: 70,
      alpha: 1,
      trail: [],
      gravity: 0.06,
      twinkle: 0, // 반짝임 주기 오프셋
    };
  }

  /**
   * 로켓 발사
   * @param {number} tx - 목표 X 위치 (클릭 위치)
   * @param {number} ty - 목표 Y 위치 (클릭 위치)
   */
  _launch(tx, ty) {
    const startX = tx + (Math.random() - 0.5) * 60;
    this.rockets.push({
      x: startX,
      y: this.height,           // 화면 아래에서 시작
      targetX: tx,
      targetY: ty,
      speed: 7 + Math.random() * 4,
      hue: Math.random() * 360,
      type: Math.floor(Math.random() * 3), // 0:구형, 1:별형, 2:나선형
      trail: [],
    });
  }

  /**
   * 로켓이 목표 지점에 도달하면 폭발
   */
  _explode(rocket) {
    const count = 50 + Math.floor(Math.random() * 30);
    const hue = rocket.hue;
    const type = rocket.type;

    for (let i = 0; i < count; i++) {
      const p = this.pool.get();

      let angle, speed;

      if (type === 0) {
        // 구형: 균등 분산
        angle = (i / count) * Math.PI * 2;
        speed = 2 + Math.random() * 5;
      } else if (type === 1) {
        // 별형: 8방향 주 파티클 + 나머지
        if (i < 8) {
          angle = (i / 8) * Math.PI * 2;
          speed = 5 + Math.random() * 3;
        } else {
          angle = Math.random() * Math.PI * 2;
          speed = 1 + Math.random() * 4;
        }
      } else {
        // 나선형: 각도에 속도 변화 추가
        angle = (i / count) * Math.PI * 4; // 두 바퀴
        speed = (i / count) * 6 + 1;
      }

      p.x = rocket.x;
      p.y = rocket.y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 0.8 + Math.random() * 0.6;
      p.size = 1.5 + Math.random() * 3;
      p.hue = (hue + (Math.random() - 0.5) * 40) % 360;
      p.saturation = 80 + Math.random() * 20;
      p.brightness = 60 + Math.random() * 30;
      p.alpha = 1;
      p.trail = [];
      p.gravity = 0.05 + Math.random() * 0.03;
      p.twinkle = Math.random() * Math.PI * 2;
    }
  }

  onResize(w, h) {
    this.width = w;
    this.height = h;
    if (this.bg) this.bg.onResize(w, h);
  }

  update(delta, timestamp) {
    this.bg.update(delta);

    // 자동 발사
    this._autoTimer += delta;
    if (this._autoTimer >= this._autoInterval) {
      this._autoTimer = 0;
      this._autoInterval = 800 + Math.random() * 1500;
      const rx = 80 + Math.random() * (this.width - 160);
      const ry = 80 + Math.random() * (this.height * 0.5);
      this._launch(rx, ry);
    }

    // 로켓 업데이트
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 12) r.trail.shift();

      // 목표 방향으로 이동
      const dx = r.targetX - r.x;
      const dy = r.targetY - r.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < r.speed + 2) {
        // 목표 도달 → 폭발
        this._explode(r);
        this.rockets.splice(i, 1);
      } else {
        r.x += (dx / dist) * r.speed;
        r.y += (dy / dist) * r.speed;
      }
    }

    // 파티클 업데이트
    this.pool.releaseExpired((p) => {
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();

      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.98;
      p.life -= delta * 0.0012;
      p.alpha = p.life;

      return p.life <= 0;
    });
  }

  draw(ctx, w, h) {
    // 배경: 약간 잔상 효과를 주기 위해 반투명 검정으로 덮음
    this.bg.draw(ctx, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(0, 0, w, h);

    // 로켓 꼬리 그리기
    this.rockets.forEach(r => {
      for (let i = 0; i < r.trail.length; i++) {
        const t = r.trail[i];
        const alpha = (i / r.trail.length) * 0.6;
        ctx.fillStyle = `hsla(${r.hue}, 100%, 80%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 2.5 * (i / r.trail.length), 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 꼬리 잔상 (shadowBlur 없이)
    this.pool.active.forEach(p => {
      const twinkleAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.twinkle + Date.now() * 0.01));
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        const ta = (i / p.trail.length) * twinkleAlpha * 0.4;
        ctx.fillStyle = `hsla(${p.hue}, ${p.saturation}%, ${p.brightness}%, ${ta})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // 메인 파티클 (shadowBlur 한 번만 설정)
    ctx.shadowBlur = 10;
    this.pool.active.forEach(p => {
      const twinkleAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.twinkle + Date.now() * 0.01));
      ctx.shadowColor = `hsla(${p.hue}, 100%, 80%, ${twinkleAlpha})`;
      ctx.fillStyle = `hsla(${p.hue}, ${p.saturation}%, ${p.brightness}%, ${twinkleAlpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.shadowBlur = 0;
  }

  destroy() {
    this.pool.clear();
    this.rockets = [];
  }
}
