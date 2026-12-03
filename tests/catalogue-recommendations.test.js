const test=require('node:test');
const assert=require('node:assert/strict');
const recommend=require('../scripts/catalogue-recommendations');
for(const type of ['experiences','dining']){
 const entries=require(`../src/data/${type}.json`);
 test(`${type}: following mobile recommendations discovers the full catalogue before repeating`,()=>{
  const recommendations=recommend(entries,type),visited=new Set();
  let slug=entries[0].slug;
  for(let i=0;i<entries.length;i++){
   assert.ok(!visited.has(slug),`Repeated ${slug} after ${i} entries`);
   visited.add(slug);slug=recommendations.get(slug)[0].slug;
  }
  assert.equal(visited.size,entries.length);assert.equal(slug,entries[0].slug);
 });
 test(`${type}: desktop suggestions are distinct, spread exposure and avoid immediate return links`,()=>{
  const recommendations=recommend(entries,type),exposure=new Map();
  for(const current of entries){
   const related=recommendations.get(current.slug);
   assert.equal(related.length,2);assert.equal(new Set(related.map(e=>e.slug)).size,2);
   for(const entry of related){
    assert.notEqual(entry.slug,current.slug);
    assert.ok(!recommendations.get(entry.slug).some(e=>e.slug===current.slug),`${current.slug} and ${entry.slug} loop back`);
    exposure.set(entry.slug,(exposure.get(entry.slug)||0)+1);
   }
  }
  assert.equal(exposure.size,entries.length);
  assert.ok(Math.max(...exposure.values())<=3,'A few entries must not dominate recommendations');
 });
 test(`${type}: recommendations keep similar interests together and are independent of data ordering`,()=>{
  const recommendations=recommend(entries,type);
  assert.deepEqual(recommend([...entries].reverse(),type),recommendations);
  assert.ok(entries.filter(e=>recommendations.get(e.slug)[0].group===e.group).length>=entries.length*.75);
 });
}
