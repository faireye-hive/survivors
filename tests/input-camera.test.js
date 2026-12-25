import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Input } from '../src/core/Input.js';

function setup(t) {
  const window = new EventTarget();
  const document = new EventTarget();
  const canvas = new EventTarget();
  const joystick = { hidden: true, style: {} };
  const knob = { style: {} };
  const old = { window: globalThis.window, document: globalThis.document };
  Object.assign(globalThis, { window, document });
  Object.assign(document, {
    pointerLockElement: null, body: {},
    getElementById: (id) => id === 'joystick' ? joystick : knob,
    exitPointerLock() {
      this.pointerLockElement = null;
      this.dispatchEvent(new Event('pointerlockchange'));
    },
  });
  const captures = new Set();
  Object.assign(canvas, {
    style: {},
    getBoundingClientRect: () => ({ left: 10, width: 400 }),
    setPointerCapture: (id) => captures.add(id),
    hasPointerCapture: (id) => captures.has(id),
    releasePointerCapture: (id) => captures.delete(id),
  });
  let pauses = 0;
  const input = new Input(canvas, () => pauses++);
  const moves = [];
  input.setLookCallback((...pixels) => moves.push(pixels));
  const dispatch = (target, type, props) => target.dispatchEvent(
    Object.assign(new Event(type, { cancelable: true }), props),
  );
  const pointer = (type, coords = {}) => dispatch(canvas, 'pointer' + type, {
    pointerId: 1, pointerType: 'mouse', button: 0, clientX: 220, clientY: 200, ...coords,
  });
  const key = (code, props) => dispatch(window, 'keydown', { code, ...props });
  t.after(() => {
    input.destroy();
    Object.assign(globalThis, old);
  });
  return { input, canvas, document, captures, joystick, moves, key, pointer, dispatch, pauses: () => pauses };
}

test('desktop can drag before or without pointer lock; lock sends only relative mouse deltas', (t) => {
  const { input, canvas, document, pointer, dispatch, moves, key, pauses } = setup(t);
  pointer('down'); pointer('move', { clientX: 227 }); pointer('up');
  assert.deepEqual(moves, []);
  input.setLookEnabled(true);
  pointer('down'); pointer('move', { clientX: 227, clientY: 197 }); pointer('up');
  assert.deepEqual(moves, [[7, -3]]);
  let requests = 0;
  canvas.requestPointerLock = () => {
    requests++;
    document.pointerLockElement = canvas;
    document.dispatchEvent(new Event('pointerlockchange'));
  };
  pointer('down'); pointer('up');
  assert.equal(requests, 1);
  dispatch(document, 'mousemove', { movementX: -20, movementY: 15 });
  assert.deepEqual(moves[1], [-20, 15]);
  key('Escape');
  assert.equal(document.pointerLockElement, null);
  assert.equal(pauses(), 0);
  key('Escape');
  assert.equal(pauses(), 1);
});

test('mobile can move and look simultaneously; release clears both pointers but keeps enabled mode', (t) => {
  const { input, pointer, joystick, captures, moves } = setup(t);
  input.setLookEnabled(true);
  const left = { pointerId: 1, pointerType: 'touch', clientX: 100 };
  const right = { pointerId: 2, pointerType: 'touch', clientX: 300 };
  pointer('down', left);
  pointer('down', right);
  pointer('move', { ...left, clientX: 152 });
  pointer('move', { ...right, clientX: 325 });
  assert.deepEqual(input.vector(), { x: 1, y: 0 });
  assert.deepEqual(moves, [[25, 0]]);
  input.releaseLook();
  assert.deepEqual(input.vector(), { x: 0, y: 0 });
  assert.equal(joystick.hidden, true);
  assert.equal(captures.size, 0);
  pointer('down', right);
  pointer('move', { ...right, clientX: 330 });
  assert.deepEqual(moves[1], [30, 0]);
});

test('overhead preserves joystick anywhere; browser shortcuts and destroyed listeners are ignored', (t) => {
  const { input, key, pointer, moves, joystick, pauses } = setup(t);
  pointer('down', { pointerType: 'touch' });
  pointer('move', { pointerType: 'touch', clientY: 148 });
  assert.equal(joystick.hidden, false);
  assert.deepEqual(input.vector(), { x: 0, y: -1 });
  assert.deepEqual(moves, []);
  assert.equal(key('KeyP', { ctrlKey: true }), true);
  assert.equal(pauses(), 0);
  key('KeyQ');
  assert.equal(input.consumeKey('KeyQ'), true);
  input.destroy();
  key('KeyP');
  assert.equal(pauses(), 0);
});
test('pointer lock first click only looks, subsequent left/right click request attack or guard',t=>{
 const {input,canvas,document,pointer}=setup(t);input.setLookEnabled(true);
 canvas.requestPointerLock=()=>{document.pointerLockElement=canvas;document.dispatchEvent(new Event('pointerlockchange'));};
 pointer('down');pointer('up');assert.equal(input.consumeKey('KeyF'),false);
 pointer('down');assert.equal(input.consumeKey('KeyF'),true);
 pointer('down',{button:2});assert.equal(input.consumeKey('KeyG'),true);
 input.reset();assert.equal(input.consumeKey('KeyF'),false);assert.equal(input.consumeKey('KeyG'),false);
});
