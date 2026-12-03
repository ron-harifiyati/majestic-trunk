/* Keep recommendations relevant while letting readers discover the whole catalogue. */
const shared = (a = [], b = []) => a.filter(value => b.includes(value)).length;
const relevance = (a,b,type) => Number(a.group===b.group)*10 + shared(a.tags,b.tags)*2 + (type==='dining'
  ? shared(a.meals,b.meals) + Number(Boolean(a.relatedStay)&&a.relatedStay===b.relatedStay)*2
  : Number(a.timeCategory===b.timeCategory)*2 + Number(a.region===b.region) + Number(a.difficulty===b.difficulty));
function tieBreak(from,to){
 let hash=2166136261;
 for(const char of `${from.slug}/${to.slug}`)hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
 return hash;
}
module.exports=function catalogueRecommendations(entries,type){
 const ordered=[...entries].sort((a,b)=>a.slug.localeCompare(b.slug));
 const recommendations=new Map(ordered.map(entry=>[entry.slug,[]]));
 if(ordered.length<2)return recommendations;
 // The first suggestion is a single route through the complete catalogue.
 // Readers on mobile discover every entry before returning to their start.
 const route=[ordered[0]],remaining=ordered.slice(1);
 while(remaining.length){
  const current=route[route.length-1];
  remaining.sort((a,b)=>relevance(current,b,type)-relevance(current,a,type)||tieBreak(current,a)-tieBreak(current,b)||a.slug.localeCompare(b.slug));
  route.push(remaining.shift());
 }
 route.forEach((entry,index)=>recommendations.get(entry.slug).push(route[(index+1)%route.length]));
 const secondUses=new Map(ordered.map(entry=>[entry.slug,0]));
 for(const current of ordered){
  const first=recommendations.get(current.slug)[0];
  const candidates=ordered.filter(entry=>entry.slug!==current.slug&&entry.slug!==first.slug&&!recommendations.get(entry.slug).some(e=>e.slug===current.slug));
  const available=candidates.filter(entry=>secondUses.get(entry.slug)<2);
  const pool=available.length?available:candidates;
  pool.sort((a,b)=>(relevance(current,b,type)-secondUses.get(b.slug)*2)-(relevance(current,a,type)-secondUses.get(a.slug)*2)||tieBreak(current,a)-tieBreak(current,b)||a.slug.localeCompare(b.slug));
  if(pool.length){recommendations.get(current.slug).push(pool[0]);secondUses.set(pool[0].slug,secondUses.get(pool[0].slug)+1);}
 }
 return recommendations;
};
