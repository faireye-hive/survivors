import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {valleyHour,valleyElapsed,readCalendar,writeCalendar,validCalendar,VALLEY_DAY_SECONDS} from '../src/world/ValleyClock.js';
import {createTownLife,updateTownLife} from '../src/world/TownLife.js';
import {townDay} from '../src/world/TownEconomy.js';
import {celestialDirections,buildValleySky} from '../src/render/three/ValleySky.js';
import {Renderer3D} from '../src/render/three/Renderer3D.js';
import {Game} from '../src/engine/Game.js';
import {WILDLIFE_DAY} from '../src/world/WildlifeLife.js';
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const at=(h)=>{const secs=(24+h)*15,tick=Math.floor(secs/3.75);return {tick,carry:secs-tick*3.75};};

test('o relógio é a hora simulada contínua da economia, sem degraus de quinze minutos',()=>{
 const t=createTownLife();const initial=valleyHour(t.economy);approx(initial,6.25);
 updateTownLife(t,1.875);approx(valleyHour(t.economy),6.375);
 updateTownLife(t,1.875);approx(valleyHour(t.economy),6.5);
 approx(valleyElapsed(t.economy),7.5);assert.equal(WILDLIFE_DAY,VALLEY_DAY_SECONDS);
 assert.equal(valleyHour(at(23.5)),23.5);assert.equal(valleyHour(at(24.25)),.25);
 assert.equal(valleyHour(null),6);assert.equal(valleyElapsed(null,37),37);
});
test('retoma a fração exata do horário, inclusive à noite; não credita tempo fora da partida',()=>{
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 const e=at(23.875);assert.equal(writeCalendar(e,s),true);
 const first=createTownLife(readCalendar(s)),second=createTownLife(readCalendar(s));
 approx(valleyHour(first.economy),23.875);assert.equal(townDay(first.economy),townDay(e));
 assert.equal(first.economy.tick,second.economy.tick);approx(first.economy.carry,second.economy.carry);
 updateTownLife(first,3.75);approx(valleyHour(first.economy),.125);
 assert.ok(first.economy.field.readyAt>second.economy.tick);
 for(const bad of [{v:3,tick:90,carry:1},{v:1,tick:90,carry:4},{v:1,tick:-1,carry:0},{v:1,tick:1e16,carry:1}])assert.equal(validCalendar(bad),false);
 const future={getItem:()=>'{"v":3}',setItem(){assert.fail('newer save overwritten');}};
 assert.equal(writeCalendar(e,future),false);assert.equal(readCalendar({getItem:()=>'{!'}),null);assert.equal(writeCalendar(e,{setItem(){throw Error();}}),false);
});
test('leste às seis, poente às dezoito; órbitas e paleta atravessam meia-noite continuamente',()=>{
 const sun=new T.Vector3(),moon=new T.Vector3();celestialDirections(6,sun,moon);assert.ok(sun.x>.98);approx(sun.y,0);
 celestialDirections(12,sun,moon);assert.ok(sun.y>.8);assert.ok(moon.y<-.8);
 celestialDirections(18,sun,moon);assert.ok(sun.x<-.98);approx(sun.y,0);
 celestialDirections(0,sun,moon);assert.ok(moon.y>.8);assert.ok(sun.dot(moon)<-.9999);
});
test('um céu limitado segue a câmera; a sombra só invalida por intervalo ou deslocamento',()=>{
 const world=new T.Scene();world.fog=new T.Fog(0,10,100);world.background=new T.Color();const c=new T.PerspectiveCamera(),sun=new T.DirectionalLight(),a=new T.HemisphereLight(),r=new T.DirectionalLight();
 const sky=buildValleySky(world,a,sun,r),[dome,stars]=sky.root.children,uniform=dome.material.uniforms,tex=uniform.uNoise.value;
 assert.equal(sky.root.children.length,2);assert.equal(tex.image.width,128);assert.equal(stars.geometry.attributes.position.count,520);
 c.position.set(11,9,15);sky.update(at(12),c,0,0,0,1,false);
 assert.equal(sun.shadow.autoUpdate,false);assert.equal(sun.shadow.needsUpdate,true);assert.equal(stars.visible,false);assert.ok(sun.intensity>2.5);
 sun.shadow.needsUpdate=false;sky.update(at(12.001),c,0,0,0);assert.equal(sun.shadow.needsUpdate,false);
 sky.update(at(12.001),c,15,0,0);assert.equal(sun.shadow.needsUpdate,true);assert.ok(c.position.equals(sky.root.position));
 sky.update(at(23.999),c,0,0,0);const end=world.fog.color.clone();sky.update(at(.001),c,0,0,0);assert.ok(stars.visible);assert.ok(a.intensity>.7);
 assert.ok(end.toArray().every((x,i)=>Math.abs(x-world.fog.color.toArray()[i])<.002));
 const original=tex;sky.update(at(18),c,0,0,0,1,true);assert.equal(uniform.uNoise.value,original);assert.equal(uniform.uWind.value,0);
 sky.dispose();assert.equal(world.children.length,0);
});
test('instâncias não recebem céu terrestre, mas sair delas não reinicia a hora',()=>{
 const town=createTownLife(),before=valleyHour(town.economy),ids=['cave','planet-selene','ocean','house','dragon-aerie'];let rooms=0;
 const g={town,input:{consumeKey:()=>false},stepRoom(){rooms++;},worldTime:0,calendarSavedTick:town.economy.tick};
 const renderer={renderInterior(game){assert.ok(ids.includes(game.interior.id));},valleySky:{update(){assert.fail('céu externo em sala');}}};
 for(const id of ids){g.interior={id};Game.prototype.step.call(g,.2);Renderer3D.prototype.render.call(renderer,g);}
 assert.equal(rooms,ids.length);approx(valleyHour(town.economy),before+1/15);
});
