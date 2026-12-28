// Управление ПК (WASD / стрелки) + мобильный виртуальный джойстик

export class InputController {
  constructor(joystickBaseEl, joystickKnobEl) {
    this.keys = new Set();
    this.touchVec = { x: 0, y: 0 };
    this.activePointerId = null;
    this.maxRadius = 38;

    this.isTouchDevice =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches;

    this._bindKeyboard();
    if (joystickBaseEl && joystickKnobEl) {
      this._bindJoystick(joystickBaseEl, joystickKnobEl);
    }
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  _bindJoystick(base, knob) {
    const reset = () => {
      this.activePointerId = null;
      this.touchVec.x = 0;
      this.touchVec.y = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };

    base.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.activePointerId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      this._updateKnob(e, base, knob);
    });

    base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activePointerId) return;
      this._updateKnob(e, base, knob);
    });

    base.addEventListener('pointerup', (e) => {
      if (e.pointerId === this.activePointerId) reset();
    });

    base.addEventListener('pointercancel', (e) => {
      if (e.pointerId === this.activePointerId) reset();
    });
  }

  _updateKnob(e, base, knob) {
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;

    const dist = Math.hypot(dx, dy);
    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }

    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    this.touchVec.x = dx / this.maxRadius;
    this.touchVec.y = dy / this.maxRadius;
  }

  getVector() {
    let x = this.touchVec.x;
    let y = this.touchVec.y;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

    return { x, y };
  }
}
