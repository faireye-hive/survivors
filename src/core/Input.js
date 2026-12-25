import { normalize, clamp } from './math.js';

export class Input {
  constructor(canvas, onPause) {
    this.canvas = canvas;
    this.onPause = onPause;
    this.held = new Set();
    this.pressed = new Set();
    this.lookEnabled = false;
    this.onLook = null;
    this.lookPointer = null;
    this.lockPending = false;
    this.lockWanted = false;
    this.wasLocked = false;
    this.unlockTime = -Infinity;
    this.touchId = null;
    this.touchStart = { x: 0, y: 0 };
    this.touchMove = { x: 0, y: 0 };
    this.joystick = document.getElementById('joystick');
    this.knob = document.getElementById('joystick-knob');
    this.down = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Escape' && (this.locked() || Date.now() - this.unlockTime < 160)) {
        e.preventDefault();
        this.releaseLook();
        this.unlockTime = -Infinity;
        return;
      }
      const keys = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'];
      if (keys.includes(e.code) && (e.target === document.body || e.target === canvas)) e.preventDefault();
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) onPause();
      if(!e.repeat&&!this.held.has(e.code))this.pressed.add(e.code);
      this.held.add(e.code);
    };
    this.up = (e) => { this.held.delete(e.code); };
    this.blur = () => this.reset();
    this.pointerDown = (e) => {
      if (canvas.style.pointerEvents === 'none') return;
      // First unlocked click captures the mouse; only subsequent clicks
      // attack. Looking, touch dragging and choosing UI controls never fire.
      if(e.pointerType==='mouse'&&this.lookEnabled&&this.locked()){
        if(e.button===0)this.pressed.add('KeyF');
        else if(e.button===2)this.pressed.add('KeyG');
        if(e.button===0||e.button===2)e.preventDefault();
        return;
      }
      if (this.lookEnabled) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const rect = canvas.getBoundingClientRect();
        const mouse = e.pointerType === 'mouse';
        if (mouse || e.clientX >= rect.left + rect.width / 2) {
          if (this.lookPointer || this.locked() || (mouse && e.button !== 0)) return;
          this.lookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY, mouse, dragged: false };
          canvas.setPointerCapture(e.pointerId);
          e.preventDefault();
          return;
        }
      }
      if (e.pointerType === 'mouse' || this.touchId !== null) return;
      this.touchId = e.pointerId;
      this.touchStart = { x: e.clientX, y: e.clientY };
      this.touchMove = { x: 0, y: 0 };
      canvas.setPointerCapture(e.pointerId);
      this.joystick.hidden = false;
      this.joystick.style.left = e.clientX + 'px';
      this.joystick.style.top = e.clientY + 'px';
      this.knob.style.transform = 'translate(-50%,-50%)';
      e.preventDefault();
    };
    this.pointerMove = (e) => {
      if (this.lookPointer?.id === e.pointerId) {
        const pointer = this.lookPointer;
        const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.dragged ||= dx !== 0 || dy !== 0;
        if (!this.locked() && this.lookEnabled) this.onLook?.(dx, dy);
        return;
      }
      if (e.pointerId !== this.touchId) return;
      const dx = e.clientX - this.touchStart.x, dy = e.clientY - this.touchStart.y;
      const m = normalize(dx, dy), strength = clamp(Math.hypot(dx, dy) / 52, 0, 1);
      this.touchMove = { x: m.x * strength, y: m.y * strength };
      this.knob.style.transform = 'translate(calc(-50% + ' + (m.x * strength * 32) + 'px),calc(-50% + ' + (m.y * strength * 32) + 'px))';
    };
    this.pointerUp = (e) => {
      if (this.lookPointer?.id === e.pointerId) {
        const pointer = this.lookPointer;
        this.lookPointer = null;
        if (e.type === 'pointerup' && pointer.mouse && !pointer.dragged &&
            e.clientX === pointer.x && e.clientY === pointer.y) this.requestLookLock();
      }
      if (e.pointerId === this.touchId) this.endJoystick();
    };
    this.contextMenu=e=>{if(this.lookEnabled&&this.locked())e.preventDefault();};
    this.mouseMove = (e) => {
      if (this.lookEnabled && this.locked()) this.onLook?.(e.movementX, e.movementY);
    };
    this.lockChange = () => {
      if (this.locked()) {
        this.lockPending = false;
        if (!this.lookEnabled || !this.lockWanted) {
          document.exitPointerLock?.();
          return;
        }
        this.wasLocked = true;
        this.unlockTime = -Infinity;
      } else if (this.wasLocked) {
        this.wasLocked = false;
        this.lockWanted = false;
        // Some browsers release lock before the application sees the same Escape.
        this.unlockTime = Date.now();
      }
    };
    this.lockError = () => {
      this.lockPending = false;
      this.lockWanted = false;
    };
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', this.up);
    window.addEventListener('blur', this.blur);
    canvas.addEventListener('pointerdown', this.pointerDown);
    canvas.addEventListener('contextmenu',this.contextMenu);
    canvas.addEventListener('pointermove', this.pointerMove);
    canvas.addEventListener('pointerup', this.pointerUp);
    canvas.addEventListener('pointercancel', this.pointerUp);
    canvas.addEventListener('lostpointercapture', this.pointerUp);
    document.addEventListener('mousemove', this.mouseMove);
    document.addEventListener('pointerlockchange', this.lockChange);
    document.addEventListener('pointerlockerror', this.lockError);
  }
  locked() { return document.pointerLockElement === this.canvas; }
  setLookEnabled(enabled) {
    enabled = Boolean(enabled);
    if (this.lookEnabled === enabled) return;
    this.releaseLook();
    this.lookEnabled = enabled;
  }
  setLookCallback(fn) { this.onLook = typeof fn === 'function' ? fn : null; }
  requestLookLock() {
    if (!this.lookEnabled || this.lockPending || this.locked() || !this.canvas.requestPointerLock) return;
    this.lockPending = true;
    this.lockWanted = true;
    try {
      const request = this.canvas.requestPointerLock();
      // Modern implementations return a promise; guard a grant that arrives after
      // release/destroy. The lock events still handle implementations returning void.
      request?.then(() => {
        if ((!this.lookEnabled || !this.lockWanted) && this.locked()) document.exitPointerLock?.();
      }, this.lockError);
    } catch {
      this.lockError();
    }
  }
  endJoystick() {
    this.touchId = null;
    this.touchMove = { x: 0, y: 0 };
    this.joystick.hidden = true;
  }
  releaseLook() {
    const ids = [this.lookPointer?.id, this.touchId];
    this.lookPointer = null;
    this.endJoystick();
    for (const id of ids) {
      if (id != null && this.canvas.hasPointerCapture?.(id)) this.canvas.releasePointerCapture(id);
    }
    this.wasLocked = false;
    this.lockWanted = false;
    if (this.locked()) document.exitPointerLock?.();
  }
  vector() {
    let x = Number(this.held.has('KeyD') || this.held.has('ArrowRight')) - Number(this.held.has('KeyA') || this.held.has('ArrowLeft'));
    let y = Number(this.held.has('KeyS') || this.held.has('ArrowDown')) - Number(this.held.has('KeyW') || this.held.has('ArrowUp'));
    if (!x && !y) return this.touchMove;
    return normalize(x, y);
  }
  consumeKey(code){const pressed=this.pressed.has(code);this.pressed.delete(code);return pressed;}
  reset() {
    this.held.clear();
    this.pressed.clear();
    this.releaseLook();
  }
  destroy() {
    this.setLookEnabled(false);
    this.reset();
    this.onLook = null;
    window.removeEventListener('keydown', this.down);
    window.removeEventListener('keyup', this.up);
    window.removeEventListener('blur', this.blur);
    this.canvas.removeEventListener('pointerdown', this.pointerDown);
    this.canvas.removeEventListener('contextmenu',this.contextMenu);
    this.canvas.removeEventListener('pointermove', this.pointerMove);
    this.canvas.removeEventListener('pointerup', this.pointerUp);
    this.canvas.removeEventListener('pointercancel', this.pointerUp);
    this.canvas.removeEventListener('lostpointercapture', this.pointerUp);
    document.removeEventListener('mousemove', this.mouseMove);
    document.removeEventListener('pointerlockchange', this.lockChange);
    document.removeEventListener('pointerlockerror', this.lockError);
  }
}
