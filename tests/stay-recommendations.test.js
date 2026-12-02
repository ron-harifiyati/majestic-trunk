const test=require('node:test');
const assert=require('node:assert/strict');
const recommend=require('../scripts/stay-recommendations');
const lodges=require('../src/data/lodges.json');
test('following the mobile recommendation reaches every property before repeating',()=>{
 const recommendations=recommend(lodges),visited=new Set();
 let slug=lodges[0].slug;
 for(let i=0;i<lodges.length;i++){
  assert.ok(!visited.has(slug),`Repeated ${slug} after only ${i} stays`);
  visited.add(slug);slug=recommendations.get(slug)[0].slug;
 }
 assert.equal(visited.size,lodges.length);assert.equal(slug,lodges[0].slug);
});
test('desktop suggestions are distinct, never recommend the current stay, and avoid immediate return links',()=>{
 const recommendations=recommend(lodges),exposure=new Map();
 for(const current of lodges){
  const related=recommendations.get(current.slug);
  assert.equal(related.length,2);assert.equal(new Set(related.map(e=>e.slug)).size,2);
  for(const entry of related){
   assert.notEqual(entry.slug,current.slug);
   assert.ok(!recommendations.get(entry.slug).some(e=>e.slug===current.slug),`${current.slug} and ${entry.slug} loop back`);
   exposure.set(entry.slug,(exposure.get(entry.slug)||0)+1);
  }
 }
 assert.equal(exposure.size,lodges.length);
 assert.ok(Math.max(...exposure.values())<=3,'A few properties must not dominate recommendations');
});
test('suggestions remain relevant and do not depend on the catalogue file order',()=>{
 const recommendations=recommend(lodges);
 assert.deepEqual(recommend([...lodges].reverse()),recommendations);
 const sameSetting=lodges.filter(l=>recommendations.get(l.slug)[0].group===l.group);
 assert.ok(sameSetting.length>=lodges.length*.75,'Most first suggestions should share the setting');
 const selfCatering=lodges.filter(l=>l.tags.includes('self-catering'));
 assert.ok(selfCatering.some(l=>recommendations.get(l.slug).some(e=>e.tags.includes('self-catering'))));
});
