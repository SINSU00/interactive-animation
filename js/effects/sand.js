/**
 * sand.js
 * 중력 모래 시뮬레이션
 * 클릭하면 색깔 모래가 뿌려지며 아래로 떨어져 바닥에 쌓임
 */

class SandEffect {
  constructor(eventBus) {
    // 셀 크기 (픽셀) — 8px: 성능과 화질의 균형
    this.cellSize = 8;

    // 격자 (2차원 배열) — null이면 빈 셀
    this.grid = [];

    // 화면 크기
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    // 격자 열/행 개수
    this.cols = 0;
    this.rows = 0;

    // 배경 효과
    this.bg = new BackgroundEffect(eventBus);

    // 색상 오프셋
    this.hueOffset = 0;

    // 마우스 상태
    this.isPouring = false;
    this.pourX = 0;
    this.pourY = 0;

    // 이벤트 등록
    eventBus.on('down', (x, y) => { this.isPouring = true; this.pourX = x; this.pourY = y; });
    eventBus.on('drag', (x, y) => { this.pourX = x; this.pourY = y; });
    eventBus.on('up', () => { this.isPouring = false; });
    eventBus.on('click', (x, y) => this._addSandBurst(x, y));

    this._initGrid(this.width, this.height);
  }

  /**
   * 격자 초기화
   */
  _initGrid(w, h) {
    this.cols = Math.ceil(w / this.cellSize);
    this.rows = Math.ceil(h / this.cellSize);
    this.grid = [];
    for (let c = 0; c < this.cols; c++) {
      this.grid[c] = new Array(this.rows).fill(null);
    }
  }

  /**
   * 특정 위치에 모래 한 알 추가
   * @param {number} col - 격자 열
   * @param {number} row - 격자 행
   * @param {number} hue - 색상
   */
  _addSand(col, row, hue) {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) return;
    if (this.grid[col][row] !== null) return; // 이미 모래가 있음
    const brightness = 55 + Math.random() * 25;
    this.grid[col][row] = {
      // fillStyle 문자열을 생성 시 한 번만 계산 (draw에서 매번 계산하지 않음)
      color: `hsl(${Math.round(hue)}, 80%, ${Math.round(brightness)}%)`,
    };
  }

  /**
   * 클릭 시 주변에 모래를 한꺼번에 뿌림
   */
  _addSandBurst(x, y) {
    const col = Math.floor(x / this.cellSize);
    const row = Math.floor(y / this.cellSize);
    const radius = 4;
    for (let dc = -radius; dc <= radius; dc++) {
      for (let dr = -radius; dr <= radius; dr++) {
        if (dc * dc + dr * dr <= radius * radius) {
          if (Math.random() < 0.7) {
            this._addSand(col + dc, row + dr, (this.hueOffset + Math.random() * 40) % 360);
          }
        }
      }
    }
  }

  onResize(w, h) {
    this.width = w;
    this.height = h;
    this._initGrid(w, h); // 리사이즈 시 격자 초기화
    if (this.bg) this.bg.onResize(w, h);
  }

  update(delta) {
    this.bg.update(delta);
    this.hueOffset = (this.hueOffset + delta * 0.04) % 360;

    // 드래그 중이면 계속 모래 추가
    if (this.isPouring) {
      const col = Math.floor(this.pourX / this.cellSize);
      const row = Math.floor(this.pourY / this.cellSize);
      for (let i = 0; i < 5; i++) {
        const dc = Math.floor((Math.random() - 0.5) * 4);
        const dr = Math.floor((Math.random() - 0.5) * 4);
        this._addSand(col + dc, row + dr, (this.hueOffset + Math.random() * 60) % 360);
      }
    }

    // 모래 낙하 물리 시뮬레이션 (아래에서 위로 순회해야 겹침 방지)
    for (let r = this.rows - 2; r >= 0; r--) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[c][r] === null) continue; // 빈 셀 스킵

        const below = r + 1;

        if (this.grid[c][below] === null) {
          // 바로 아래가 비어있으면 내려감
          this.grid[c][below] = this.grid[c][r];
          this.grid[c][r] = null;
        } else {
          // 아래가 막혀있으면 좌하단 또는 우하단으로 이동
          const goLeft = Math.random() < 0.5;
          const dl = goLeft ? -1 : 1;
          const dr2 = -dl;

          const c1 = c + dl;
          const c2 = c + dr2;

          if (c1 >= 0 && c1 < this.cols && this.grid[c1][below] === null) {
            this.grid[c1][below] = this.grid[c][r];
            this.grid[c][r] = null;
          } else if (c2 >= 0 && c2 < this.cols && this.grid[c2][below] === null) {
            this.grid[c2][below] = this.grid[c][r];
            this.grid[c][r] = null;
          }
          // 양쪽 다 막히면 정지 (쌓임)
        }
      }
    }
  }

  draw(ctx, w, h) {
    this.bg.draw(ctx, w, h);

    const cs = this.cellSize;

    // 활성화된 모래 셀만 그리기
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const cell = this.grid[c][r];
        if (cell === null) continue;

        ctx.fillStyle = cell.color;
        ctx.fillRect(c * cs, r * cs, cs, cs);
      }
    }
  }

  destroy() {
    this._initGrid(this.width, this.height);
  }
}
