import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasDirection,atlasHeading} from '../src/ui/AtlasCompass.js';
import {mapYaw} from '../src/ui/MapProjection.js';

test('a bússola Atlas usa a mesma orientação da seta do mapa',()=>{
  const rose=['N','NE','E','SE','S','SO','O','NO'];
  rose.forEach((cardinal,i)=>{
    const yaw=i*Math.PI/4;
    assert.equal(atlasDirection(mapYaw({viewMode:'first',gaze:{yaw}},{facing:0})),cardinal);
    assert.equal(atlasDirection(mapYaw({viewMode:'overhead'},{facing:yaw-Math.PI/2})),cardinal);
  });
  assert.equal(atlasDirection(-Number.EPSILON),'N');
  assert.equal(atlasDirection(2*Math.PI+.02),'N');
  assert.equal(atlasHeading(NaN),0);
  assert.equal(atlasHeading(-Math.PI/2),270);
});
