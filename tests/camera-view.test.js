import test from 'node:test';
import assert from 'node:assert/strict';
import {lookDirection,cameraRelativeMove,rotateGaze,DEFAULT_GAZE,cameraPreference,rememberCamera,CAMERA_PREF_KEY,facingScore,FIRST,OVERHEAD} from '../src/core/CameraView.js';
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,[a,b]);
test('first-person movement rotates with the view, preserving speed and side steps',()=>{
  const forward={x:0,y:-1},right={x:1,y:0};
  const east=cameraRelativeMove(forward,Math.PI/2);
  const south=cameraRelativeMove(right,Math.PI/2);
  almost(east.x,1);almost(east.y,0);
  almost(south.x,0);almost(south.y,1);
  const diagonal=cameraRelativeMove({x:.70710678,y:-.70710678},.825);
  almost(Math.hypot(diagonal.x,diagonal.y),Math.hypot(.70710678,.70710678));
  const d=lookDirection({yaw:0,pitch:0});almost(d.x,0);almost(d.z,-1);
});
test('camera look has vertical limits and preference does not overwrite campaign data',()=>{
  const sky=rotateGaze(DEFAULT_GAZE,1e6,-1e6),floor=rotateGaze(DEFAULT_GAZE,-1e6,1e6);
  assert.ok(sky.pitch<Math.PI/2&&sky.pitch>1);
  assert.ok(floor.pitch>-Math.PI/2&&floor.pitch<-1);
  assert.ok(Math.abs(sky.yaw)<=Math.PI&&Math.abs(floor.yaw)<=Math.PI);
  const d=lookDirection(sky);almost(Math.hypot(d.x,d.y,d.z),1);
  const values=new Map([['cronicas_eter_campaign_v1','garden']]);
  const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  assert.equal(cameraPreference(storage),FIRST);
  rememberCamera(OVERHEAD,storage);
  assert.equal(cameraPreference(storage),OVERHEAD);
  assert.equal(values.get(CAMERA_PREF_KEY),OVERHEAD);
  assert.equal(values.get('cronicas_eter_campaign_v1'),'garden');
});
test('in first person, interact prefers the object in front, without losing near objects',()=>{
  const p={x:0,y:0};
  assert.ok(facingScore(p,{x:0,y:-53},0)<facingScore(p,{x:35,y:0},0));
  assert.equal(facingScore(p,{x:0,y:54},0),Infinity);
  assert.ok(Number.isFinite(facingScore(p,{x:0,y:18},0)));
});
