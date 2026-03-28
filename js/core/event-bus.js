/**
 * event-bus.js
 * 마우스와 터치 이벤트를 하나의 인터페이스로 통합 관리
 * 모바일과 데스크탑 모두에서 같은 방식으로 동작하게 해줌
 */

class EventBus {
  constructor(canvas) {
    this.canvas = canvas;

    // 현재 마우스/터치 위치
    this.mouseX = 0;
    this.mouseY = 0;

    // 마우스 버튼이 눌려 있는지 여부 (드래그 감지용)
    this.isDown = false;

    // 이벤트 콜백 목록 (각 이벤트 타입별 구독자 목록)
    this.listeners = {
      move: [],
      click: [],
      down: [],
      up: [],
      drag: [],
    };

    this._bind();
  }

  /**
   * 이벤트 핸들러를 캔버스에 등록
   */
  _bind() {
    // ── 마우스 이벤트 ──
    this.canvas.addEventListener('mousemove', (e) => {
      const { x, y } = this._getPos(e);
      this.mouseX = x;
      this.mouseY = y;
      this._emit('move', x, y);
      if (this.isDown) this._emit('drag', x, y);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this.isDown = true;
      const { x, y } = this._getPos(e);
      this._emit('down', x, y);
    });

    this.canvas.addEventListener('mouseup', (e) => {
      this.isDown = false;
      const { x, y } = this._getPos(e);
      this._emit('up', x, y);
    });

    this.canvas.addEventListener('click', (e) => {
      const { x, y } = this._getPos(e);
      this._emit('click', x, y);
    });

    // ── 터치 이벤트 (모바일) ──
    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault(); // 스크롤 방지
      const { x, y } = this._getPos(e.touches[0]);
      this.mouseX = x;
      this.mouseY = y;
      this._emit('move', x, y);
      this._emit('drag', x, y);
    }, { passive: false });

    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.isDown = true;
      const { x, y } = this._getPos(e.touches[0]);
      this.mouseX = x;
      this.mouseY = y;
      this._emit('down', x, y);
      this._emit('click', x, y);
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      this.isDown = false;
      this._emit('up', this.mouseX, this.mouseY);
    });
  }

  /**
   * 이벤트 좌표를 캔버스 기준 좌표로 변환
   * (캔버스가 전체 화면이 아닐 경우에도 정확히 동작)
   */
  _getPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left),
      y: (e.clientY - rect.top),
    };
  }

  /**
   * 특정 이벤트 타입에 콜백 함수 등록
   * @param {string} type - 이벤트 타입 ('move', 'click', 'drag', 'down', 'up')
   * @param {function} fn - 호출할 함수 (x, y 인자)
   */
  on(type, fn) {
    if (this.listeners[type]) {
      this.listeners[type].push(fn);
    }
  }

  /**
   * 등록된 콜백 함수 제거
   */
  off(type, fn) {
    if (this.listeners[type]) {
      this.listeners[type] = this.listeners[type].filter(f => f !== fn);
    }
  }

  /**
   * 특정 이벤트 타입의 모든 콜백 제거 (모드 전환 시 사용)
   */
  clearAll() {
    for (const key in this.listeners) {
      this.listeners[key] = [];
    }
  }

  /**
   * 내부 이벤트 발생 (등록된 콜백 모두 호출)
   */
  _emit(type, x, y) {
    if (this.listeners[type]) {
      this.listeners[type].forEach(fn => fn(x, y));
    }
  }
}
