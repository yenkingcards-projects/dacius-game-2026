import assert from 'node:assert/strict';
import { STORY, storyArchive, CH_REWARD, EPI_REWARD, STORY_LEN } from '../js/story.js';
import { PAGES, BOOKS, originalPagesFound } from '../js/lore.js';
const ids=['dacius','twobeard','kenny','barnold','thrillhouse','bbear'];
assert.deepEqual(Object.keys(STORY),ids);
assert.equal(STORY_LEN,7);assert.equal(EPI_REWARD,25);
assert.deepEqual(Array.from({length:6},(_,i)=>CH_REWARD(i+1)),[5,7,9,11,13,15]);
const valid=new Set(['queen','princess','princess2','casual','dacius']);
for(const id of ids){
  const r=STORY[id];
  assert.equal(r.chapters.length,6);assert.equal(r.gauntlet.length,2);
  for(const sc of [...r.chapters.flatMap((c,i)=>{assert(c.title&&c.open.length>=2);if(i<5)assert(c.done.length>=2);return [c.open,...(c.done?[c.done]:[])];}),r.finale,...r.gauntlet,r.epilogue]){
    assert(sc.length>=2);
    for(const [speaker,line] of sc){assert(valid.has(speaker));assert(typeof line==='string'&&line.length>=3&&line.length<=180&&!line.includes('—'),id+' '+line);}
  }
  assert.deepEqual(storyArchive(id,{}),[]);
  const seen={seenCh:{0:true,2:true},story:{ch:0,epi:false}};
  const snapshot=JSON.stringify(seen),partial=storyArchive(id,seen);
  assert.deepEqual(partial.map(e=>e.id),['ch0','ch2']);
  assert(partial.every(e=>e.scenes.length===1&&!e.complete));assert.equal(JSON.stringify(seen),snapshot);
  const one=storyArchive(id,{story:{ch:1,epi:false}});
  assert.deepEqual(one.map(e=>e.id),['ch0']);
  assert.deepEqual(one[0].scenes[1].lines,r.chapters[0].done);
  const six=storyArchive(id,{story:{ch:6,epi:false}});
  assert.equal(six.length,6);assert.deepEqual(six[5].scenes[1].lines,r.finale);
  const all=storyArchive(id,{story:{ch:6,epi:true}});
  assert.equal(all.length,7);assert.equal(all.at(-1).id,'epi');
  assert.deepEqual(all.at(-1).scenes[2].lines,r.epilogue);assert.equal(all.at(-1).scenes.length,3);
}
assert.equal(BOOKS.length,10);
assert.equal(PAGES.length,88);
assert.equal(new Set(PAGES.map(p=>p.id)).size,88);
const added=PAGES.filter(p=>p.book==='ledger'), prior=PAGES.filter(p=>p.book!=='ledger');
assert.equal(added.length,8);assert.equal(prior.length,80);
for(const p of added){assert(p.v.length>=5&&p.v.length<=10);assert(p.v.every(x=>x.length>5&&!x.includes('—')));}
const allNew=Object.fromEntries(added.map(p=>[p.id,1]));
assert.equal(originalPagesFound(allNew),0);
assert.equal(originalPagesFound({...allNew,...Object.fromEntries(prior.slice(0,39).map(p=>[p.id,1]))}),39);
const find=id=>PAGES.find(p=>p.id===id);
const stats={pages:39,told:4,story:Object.fromEntries(ids.map(id=>[id,6]))};
assert(!find('l_queen').open(stats));assert(!find('x_queen').open(stats));stats.pages=40;
assert(find('l_queen').open(stats));assert(find('x_queen').open(stats));
stats.told=3;assert(!find('l_queen').open(stats));assert(find('x_queen').open(stats));
assert(!find('x_last').open({pages:49}));assert(find('x_last').open({pages:50}));
console.log('All six stories, replay gating, 8 ledger pages, rewards, and legacy lore pacing passed.');
