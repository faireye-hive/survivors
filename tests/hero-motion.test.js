import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {humanoid,animateActor,creature} from '../src/render/three/Models.js';
import {heroFootTarget,solveHeroLeg} from '../src/render/three/HeroMotion.js';
import {updateCombat} from '../src/systems/Combat.js';

const forms=['guardian','mage','ranger'];
const weapon={guardian:'blade',mage:'bolt',ranger:'dagger'};
const stride={guardian:1.68,mage:1.82,ranger:1.94};
const activity=(patch={})=>({vx:0,vy:0,facing:0,hp:100,attackPose:0,...patch});
const y=(node)=>node.getWorldPosition(new T.Vector3()).y;

test('stance follows speed and IK reconstructs the exact reachable ankle goal',()=>{
  const start=heroFootTarget(.1,1.8,1,.23,1), end=heroFootTarget(.25,1.8,1,.23,1);
  assert.equal(start.planted,true);assert.equal(end.lift,0);
  assert.ok(Math.abs(end.z-start.z+.27)<1e-12);
  assert.ok(heroFootTarget(.79,1.8,1,.23,1).lift>.22);
  const a=.415,b=.36,targetY=-.68,targetZ=.31;
  const p=solveHeroLeg(a,b,targetY,targetZ);
  assert.ok(Math.abs(-a*Math.cos(p.thigh)-b*Math.cos(p.thigh+p.knee)-targetY)<1e-12);
  assert.ok(Math.abs(-a*Math.sin(p.thigh)-b*Math.sin(p.thigh+p.knee)-targetZ)<1e-12);
  assert.ok(p.knee>0 && Math.abs(p.ankle+p.knee+p.thigh)<1e-12);
});

for(const form of forms){
  test(`${form}: held contacts, idle recovery, and pose isolation on the authored runtime model`,()=>{
    const hero=humanoid(form);
    assert.equal(hero.userData.asset,'survivor-v2');
    assert.equal(hero.userData.animateWarrior,undefined);
    const {rig,model}=hero.userData;
    const feet=[rig.footL,rig.footR];
    const neutral=feet.map(y);
    let footFrames=0,highestLift=0;
    const run=Object.freeze(activity({vx:190,vy:130}));
    let time=0;
    for(let i=0;i<90;i++){
      time+=1/60;
      const motion=animateActor(hero,run,time);
      assert.equal(motion.label,'run');
      for(const [side,foot] of feet.entries()){
        const target=heroFootTarget(motion.phase+side*.5,stride[form],motion.blend,.2,1);
        const height=y(foot)-neutral[side];
        if(target.planted){footFrames++;assert.ok(Math.abs(height)<.002,`plant ${i}/${side}: ${height}`);}
        else highestLift=Math.max(highestLift,height);
      }
    }
    assert.ok(footFrames>75);assert.ok(highestLift>.15);
    assert.ok(model.rotation.y>0 && model.rotation.y<Math.PI/2);
    for(let i=0;i<80;i++)animateActor(hero,activity(),time+=1/60);
    assert.equal(hero.userData.heroMotion.label,'idle');
    assert.equal(rig.left.rotation.x,0);
    assert.equal(rig.kneeL.rotation.x,0);
    assert.equal(rig.footL.rotation.x,0);
    assert.equal(hero.position.y,0);
    assert.equal(run.vx,190);
  });

  test(`${form}: combat moves the correct gear without blinking on damage`,()=>{
    const hero=humanoid(form), rig=hero.userData.rig;
    animateActor(hero,activity(),1);
    const idle=rig.armR.rotation.x;
    const attacked=animateActor(hero,activity({attackPose:.208,visualAttack:{kind:weapon[form],facing:0}}),1.08);
    assert.equal(attacked.label,weapon[form]);
    assert.ok(rig.armR.rotation.x<idle-.8);
    assert.ok(rig.forearmR.rotation.x<-.17);
    const hit=animateActor(hero,activity({hp:80,inv:.5}),1.12);
    assert.equal(hit.label,'hit');
    assert.equal(hit.impact,1);
    assert.equal(hero.visible,true);
    assert.equal(animateActor(hero,activity({hp:80,inv:.1}),1.49).impact>0,true);
    for(let t=1.51;t<1.9;t+=.02)animateActor(hero,activity({hp:80,inv:.1}),t);
    assert.equal(hero.userData.heroMotion.label,'idle');
    assert.equal(hero.visible,true);
  });
}

test('short detours turn by the short arc and reduced motion softens lean without losing contacts',()=>{
  const normal=humanoid('ranger'),quiet=humanoid('ranger');
  const a=activity({vx:0,vy:-210});
  animateActor(normal,a,1);animateActor(quiet,a,1,{reducedMotion:true});
  assert.ok(Math.abs(quiet.userData.rig.torso.rotation.x)<Math.abs(normal.userData.rig.torso.rotation.x)*.55);
  const start=normal.userData.model.rotation.y;
  animateActor(normal,activity({vx:-2,vy:-210}),1+1/60);
  assert.ok(Math.abs(normal.userData.model.rotation.y-start)<.02);
  const mob=creature('skeleton');
  animateActor(mob,{vx:200,vy:0},1);
  assert.equal(mob.userData.heroMotion,undefined);
});

test('visual attack cue records the real chosen weapon and target without changing cooldown or hits',()=>{
  const player={x:0,y:0,facing:0,might:1};
  const game={player,enemies:[{x:0,y:100,hp:20,radius:10}],weapons:[{id:'bolt',level:1,cooldown:0}],
    projectiles:[],effects:[],audio:{play:()=>{}},floatTexts:[],burst:()=>{},addText:()=>{}};
  updateCombat(game,0);
  assert.deepEqual(player.visualAttack,{kind:'bolt',facing:Math.PI/2});
  assert.equal(player.attackPose,.27);
  assert.equal(game.projectiles.length,1);
  assert.equal(game.enemies[0].hp,20);
});
