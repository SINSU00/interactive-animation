/**
 * object-pool.js
 * 파티클 객체 재사용 풀
 * 새 객체를 계속 만들지 않고 다 쓴 객체를 재활용해 메모리 낭비를 줄임
 */

class ObjectPool {
  constructor(createFn, maxSize = 1000) {
    // 비활성 객체 저장소 (재사용 대기 중)
    this.pool = [];
    // 현재 화면에서 활성화된 객체 목록
    this.active = [];
    // 새 객체를 만드는 함수 (외부에서 주입)
    this.createFn = createFn;
    // 풀 최대 크기 (너무 많이 쌓이지 않도록 제한)
    this.maxSize = maxSize;
  }

  /**
   * 풀에서 객체 하나를 꺼냄
   * 재사용 가능한 객체가 있으면 그걸 쓰고, 없으면 새로 만듦
   */
  get() {
    let obj;
    if (this.pool.length > 0) {
      // 재사용 가능한 객체가 있으면 꺼내서 씀
      obj = this.pool.pop();
    } else {
      // 없으면 새로 만듦
      obj = this.createFn();
    }
    this.active.push(obj);
    return obj;
  }

  /**
   * 다 쓴 객체를 풀에 반환
   * @param {object} obj - 반환할 객체
   */
  release(obj) {
    // active 배열에서 제거
    const idx = this.active.indexOf(obj);
    if (idx !== -1) this.active.splice(idx, 1);

    // 풀 최대 크기를 넘지 않으면 재사용 대기열에 추가
    if (this.pool.length < this.maxSize) {
      this.pool.push(obj);
    }
  }

  /**
   * 수명이 끝난 객체들을 한꺼번에 정리
   * @param {function} isExpired - 객체가 만료됐는지 판별하는 함수
   */
  releaseExpired(isExpired) {
    // 뒤에서부터 순회해야 splice로 인한 인덱스 오류 방지
    for (let i = this.active.length - 1; i >= 0; i--) {
      if (isExpired(this.active[i])) {
        this.release(this.active[i]);
      }
    }
  }

  /**
   * 모든 활성 객체를 풀로 돌려보내고 초기화
   */
  clear() {
    while (this.active.length > 0) {
      this.pool.push(this.active.pop());
    }
  }
}
