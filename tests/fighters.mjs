import assert from 'node:assert/strict';
import { choosePose, prepareFighters, paintFighter } from '../src/fighters.js';
import { readFileSync } from 'node:fs';

const types = new Set();
for (let i = 1; i <= 10; i++) {
  const level = JSON.parse(readFileSync(new URL('../src/stages/'+i+'.json', import.meta.url)));
  level.roster.forEach(id => types.add(id));
}
assert.equal(types.size, 5);
const hero = {id:-1,art:'k0'};
const fight = {hero};
const looks = new Set();
for (const id of [...types, ...Array.from({length:10},(_,i)=>24+i)]) {
  const u = {id,art:'enemy'};
  const [sheet] = choosePose(u,fight);
  assert.ok(sheet >= 0 && sheet < 5);
  looks.add(sheet);
  for (const running of [false,true]) {
    const rate = running ? 12 : 8;
    for(let i=0; i<4; i++) {
      Object.assign(u,{stride:(i+0.1)/rate,running});
      assert.equal(choosePose(u,fight)[1],i+(running?4:0));
    }
  }
  for (const [warn, move, expected] of [[.5,0,8],[.1,0,9],[0,.22,10],[0,.05,11]]) {
    Object.assign(u,{warn,move});
    assert.equal(choosePose(u,fight)[1],expected);
  }
}
assert.equal(looks.size, 5);
prepareFighters({textures:{get:name=>({getSourceImage:()=>name})}});
const ctx = {drawImage(name,x,y,w,h) {
  const png = readFileSync(new URL('../public/fighters/'+name+'.png',import.meta.url));
  assert.equal(png[25],6);
  assert.ok(x >= 0 && y >= 0 && x+w <= png.readUInt32BE(16) && y+h <= png.readUInt32BE(20));
}};
for(const u of [hero,...[...types].map(id=>({id,art:'enemy'}))]) {
  paintFighter(ctx,u,140,fight,0);
  for(const running of [true,false]) for(let i=0;i<4;i++) {
    Object.assign(u,{stride:(i+.1)/(running?12:8),running});
    paintFighter(ctx,u,140,fight,0);
  }
}
console.log('Five looks, all ten commanders and movement cycles verified.');
