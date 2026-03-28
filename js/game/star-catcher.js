/**
 * star-catcher.js
 * 미니게임: 별 잡기
 * 화면에 나타난 빛나는 별을 사라지기 전에 클릭해서 점수를 얻는 반응속도 게임
 */

class StarCatcherGame {
  constructor(eventBus) {
    // ── 게임 상태 ──
    this.score = 0;
    this.combo = 0;
    this.lives = 3;
    this.level = 1;
    this.isPlaying = false;

    // 화면에 있는 별 목록
    this.stars = [];

    // 별 생성 타이머
    this._spawnTimer = 0;

    // 레벨별 별 생성 간격 (ms)
    this._spawnInterval = 1200;

    // 파티클 (클릭 성공 시 터지는 효과)
    this.pool = new ObjectPool(() => ({
      x: 0, y: 0, vx: 0, vy: 0, life: 0, hue: 0, size: 0
    }), 300);

    // 배경 효과
    this.bg = new BackgroundEffect(eventBus);

    // 화면 크기
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // DOM 요소 참조
    this._ui = {
      gameUI: document.getElementById('game-ui'),
      scoreVal: document.getElementById('score-value'),
      levelVal: document.getElementById('level-value'),
      comboEl: document.getElementById('game-combo'),
      comboVal: document.getElementById('combo-value'),
      hearts: [
        document.getElementById('heart-1'),
        document.getElementById('heart-2'),
        document.getElementById('heart-3'),
      ],
      levelUpNotice: document.getElementById('level-up-notice'),
      gameOverScreen: document.getElementById('game-over-screen'),
      finalScore: document.getElementById('final-score'),
      restartBtn: document.getElementById('restart-btn'),
      exitBtn: document.getElementById('exit-game-btn'),
    };

    // 다시 시작 버튼
    this._ui.restartBtn.addEventListener('click', () => this.start());
    this._ui.exitBtn.addEventListener('click', () => {
      // main.js의 모드 전환으로 돌아감
      document.querySelector('.mode-btn[data-mode="particles"]').click();
    });

    // 클릭 이벤트 (별 클릭 처리)
    this._clickHandler = (x, y) => this._handleClick(x, y);
    eventBus.on('click', this._clickHandler);
    this._eventBus = eventBus;
  }

  /**
   * 현재 레벨에 따른 설정값 반환
   */
  _getLevelConfig() {
    const configs = [
      { lifespan: 3000, maxRadius: 40, maxStars: 2, spawnInterval: 1200 },  // 레벨 1
      { lifespan: 2700, maxRadius: 36, maxStars: 2, spawnInterval: 1100 },  // 레벨 2
      { lifespan: 2400, maxRadius: 32, maxStars: 3, spawnInterval: 1000 },  // 레벨 3
      { lifespan: 2100, maxRadius: 28, maxStars: 3, spawnInterval: 900 },   // 레벨 4
      { lifespan: 1800, maxRadius: 25, maxStars: 4, spawnInterval: 850 },   // 레벨 5
      { lifespan: 1600, maxRadius: 22, maxStars: 4, spawnInterval: 800 },   // 레벨 6
      { lifespan: 1400, maxRadius: 20, maxStars: 4, spawnInterval: 750 },   // 레벨 7
      { lifespan: 1200, maxRadius: 18, maxStars: 5, spawnInterval: 700 },   // 레벨 8
      { lifespan: 1000, maxRadius: 15, maxStars: 5, spawnInterval: 650 },   // 레벨 9
      { lifespan: 700,  maxRadius: 12, maxStars: 6, spawnInterval: 600 },   // 레벨 10
    ];
    return configs[Math.min(this.level - 1, 9)];
  }

  /**
   * 게임 시작
   */
  start() {
    this.score = 0;
    this.combo = 0;
    this.lives = 3;
    this.level = 1;
    this.stars = [];
    this.isPlaying = true;
    this._spawnTimer = 0;

    // UI 표시
    this._ui.gameUI.classList.remove('hidden');
    this._ui.gameOverScreen.classList.add('hidden');
    this._updateUI();

    // 목숨 하트 복원
    this._ui.hearts.forEach(h => h.classList.remove('lost'));
  }

  /**
   * 게임 종료
   */
  _gameOver() {
    this.isPlaying = false;
    this._ui.gameUI.classList.add('hidden');
    this._ui.finalScore.textContent = this.score.toLocaleString();
    this._ui.gameOverScreen.classList.remove('hidden');
  }

  /**
   * 별 생성
   */
  _spawnStar() {
    const cfg = this._getLevelConfig();
    const margin = 80;
    const radius = cfg.maxRadius * (0.6 + Math.random() * 0.4);

    this.stars.push({
      x: margin + Math.random() * (this.width - margin * 2),
      y: margin + Math.random() * (this.height * 0.7),
      radius,
      lifespan: cfg.lifespan,
      bornAt: Date.now(),
      hue: Math.random() * 360,
      // 점수: 별이 작을수록 높음
      points: Math.round(100 + (cfg.maxRadius - radius) * 10),
      state: 'appearing', // 'appearing' | 'visible' | 'disappearing'
      pulseOffset: Math.random() * Math.PI * 2,
    });
  }

  /**
   * 클릭 시 별을 맞췄는지 판별
   */
  _handleClick(x, y) {
    if (!this.isPlaying) return;

    let hit = false;
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];
      const dx = x - s.x;
      const dy = y - s.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // 클릭 판정 범위: 별 반지름 + 여유 12px
      if (dist <= s.radius + 12) {
        hit = true;

        // 남은 수명 비율로 속도 보너스 계산
        const elapsed = Date.now() - s.bornAt;
        const remaining = 1 - elapsed / s.lifespan;
        const speedBonus = 1 + remaining;

        // 콤보 증가
        this.combo++;
        const comboMultiplier = 1 + this.combo * 0.1;

        // 최종 점수 계산
        const earned = Math.round(s.points * comboMultiplier * speedBonus);
        this.score += earned;

        // 클릭 폭발 파티클 생성
        this._burstParticles(s.x, s.y, s.hue);

        // 별 제거
        this.stars.splice(i, 1);

        // 점수 팝업 표시
        this._showScorePopup(x, y, `+${earned}`);

        // 레벨 업 체크
        this._checkLevelUp();

        this._updateUI();
        break;
      }
    }

    // 별을 못 맞췄으면 (빈 곳 클릭)
    if (!hit) {
      // 클릭 미스는 패널티 없음 (게임 편의성)
    }
  }

  /**
   * 별이 사라지면 목숨 감소
   */
  _missedStar() {
    this.combo = 0;
    this.lives--;

    // 하트 UI 업데이트
    if (this.lives >= 0 && this.lives < 3) {
      this._ui.hearts[this.lives].classList.add('lost');
    }

    this._updateUI();

    if (this.lives <= 0) {
      this._gameOver();
    }
  }

  /**
   * 레벨 업 체크 (100점마다 레벨 업)
   */
  _checkLevelUp() {
    const newLevel = Math.min(10, Math.floor(this.score / 500) + 1);
    if (newLevel > this.level) {
      this.level = newLevel;
      this._showLevelUpNotice();
    }
  }

  /**
   * 레벨 업 애니메이션 표시
   */
  _showLevelUpNotice() {
    const el = this._ui.levelUpNotice;
    el.textContent = `레벨 ${this.level}!`;
    el.classList.remove('hidden');
    clearTimeout(this._levelUpTimer);
    this._levelUpTimer = setTimeout(() => el.classList.add('hidden'), 1500);
  }

  /**
   * 점수 팝업 (캔버스 위에 DOM으로 표시)
   */
  _showScorePopup(x, y, text) {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = `
      position: fixed;
      left: ${x}px;
      top: ${y}px;
      transform: translate(-50%, -50%);
      color: #ffd700;
      font-size: 1.3rem;
      font-weight: bold;
      text-shadow: 0 0 10px rgba(255,215,0,0.8);
      pointer-events: none;
      z-index: 25;
      animation: fadeUp 0.8s ease forwards;
    `;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  /**
   * 클릭 성공 시 파티클 폭발 효과
   */
  _burstParticles(x, y, hue) {
    for (let i = 0; i < 20; i++) {
      const p = this.pool.get();
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = 1;
      p.hue = (hue + (Math.random() - 0.5) * 30) % 360;
      p.size = 2 + Math.random() * 4;
    }
  }

  _updateUI() {
    this._ui.scoreVal.textContent = this.score.toLocaleString();
    this._ui.levelVal.textContent = this.level;

    if (this.combo >= 2) {
      this._ui.comboEl.classList.remove('hidden');
      this._ui.comboVal.textContent = this.combo;
    } else {
      this._ui.comboEl.classList.add('hidden');
    }
  }

  onResize(w, h) {
    this.width = w;
    this.height = h;
    if (this.bg) this.bg.onResize(w, h);
  }

  update(delta, timestamp) {
    this.bg.update(delta);

    if (!this.isPlaying) return;

    const cfg = this._getLevelConfig();
    const now = Date.now();

    // 별 생성
    this._spawnTimer += delta;
    if (this._spawnTimer >= cfg.spawnInterval && this.stars.length < cfg.maxStars) {
      this._spawnTimer = 0;
      this._spawnStar();
    }

    // 별 상태 업데이트
    for (let i = this.stars.length - 1; i >= 0; i--) {
      const s = this.stars[i];
      const elapsed = now - s.bornAt;
      const progress = elapsed / s.lifespan; // 0 → 1

      if (progress < 0.15) {
        s.state = 'appearing';
      } else if (progress < 0.8) {
        s.state = 'visible';
      } else {
        s.state = 'disappearing';
      }

      // 수명 만료 시 제거 + 목숨 감소
      if (elapsed >= s.lifespan) {
        this.stars.splice(i, 1);
        this._missedStar();
      }
    }

    // 파티클 업데이트
    this.pool.releaseExpired((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.vx *= 0.96;
      p.life -= delta * 0.002;
      return p.life <= 0;
    });
  }

  draw(ctx, w, h) {
    this.bg.draw(ctx, w, h);

    const now = Date.now();

    // 별 그리기
    this.stars.forEach(s => {
      const elapsed = now - s.bornAt;
      const progress = elapsed / s.lifespan;

      // 투명도: 나타날 때 서서히 등장, 사라질 때 서서히 소멸
      let alpha;
      if (progress < 0.15) {
        alpha = progress / 0.15;
      } else if (progress < 0.8) {
        alpha = 1;
      } else {
        alpha = 1 - (progress - 0.8) / 0.2;
      }
      alpha = Math.max(0, Math.min(1, alpha));

      // 펄스 (맥동) 효과: sin 함수로 크기 변화
      const pulse = 1 + 0.15 * Math.sin(now * 0.005 + s.pulseOffset);
      const r = s.radius * pulse;

      // 시간이 얼마 안 남으면 빨갛게 변함 (긴박감 표현)
      const hue = progress > 0.7
        ? s.hue * (1 - (progress - 0.7) / 0.3)  // 빨간색으로 변환
        : s.hue;

      // 글로우 효과
      ctx.shadowBlur = 30;
      ctx.shadowColor = `hsla(${hue}, 100%, 70%, ${alpha * 0.8})`;

      // 별 그리기
      ctx.fillStyle = `hsla(${hue}, 100%, 75%, ${alpha})`;
      ctx.beginPath();
      this._drawStar(ctx, s.x, s.y, r, r * 0.45);
      ctx.fill();

      // 중심 밝은 점
      ctx.fillStyle = `hsla(${hue}, 60%, 95%, ${alpha * 0.9})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * 0.25, 0, Math.PI * 2);
      ctx.fill();

      // 남은 시간 게이지 (원형 테두리)
      const remaining = 1 - progress;
      ctx.strokeStyle = `hsla(${hue}, 100%, 70%, ${alpha * 0.5})`;
      ctx.lineWidth = 2;
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remaining);
      ctx.stroke();
    });

    ctx.shadowBlur = 0;

    // 파티클 그리기
    this.pool.active.forEach(p => {
      ctx.shadowBlur = 8;
      ctx.shadowColor = `hsla(${p.hue}, 100%, 70%, ${p.life})`;
      ctx.fillStyle = `hsla(${p.hue}, 100%, 75%, ${p.life})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.shadowBlur = 0;
  }

  /**
   * 5각 별 모양 그리기
   */
  _drawStar(ctx, x, y, outerR, innerR) {
    const points = 5;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const angle = (i * Math.PI) / points - Math.PI / 2;
      const r = i % 2 === 0 ? outerR : innerR;
      if (i === 0) ctx.moveTo(x + r * Math.cos(angle), y + r * Math.sin(angle));
      else ctx.lineTo(x + r * Math.cos(angle), y + r * Math.sin(angle));
    }
    ctx.closePath();
  }

  destroy() {
    this.isPlaying = false;
    this.stars = [];
    this.pool.clear();
    this._ui.gameUI.classList.add('hidden');
    this._ui.gameOverScreen.classList.add('hidden');
    this._ui.levelUpNotice.classList.add('hidden');
  }
}
