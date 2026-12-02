/* Relevant, stable suggestions without trapping readers between two stays. */
const featureWeights={'self-catering':12,camping:12,'accessible-rooms':3,'adults-only':4,'safari-activities':4};
const relevance=(a,b)=>Number(a.group===b.group)*10+Number(a.propertyType===b.propertyType)*2+a.tags.reduce((score,tag)=>score+(b.tags.includes(tag)?featureWeights[tag]||1:0),0);
function tieBreak(from,to){
 let hash=2166136261;
 for(const char of `${from.slug}/${to.slug}`)hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
 return hash;
}
module.exports=function stayRecommendations(entries){
 const ordered=[...entries].sort((a,b)=>a.slug.localeCompare(b.slug));
 const recommendations=new Map(ordered.map(entry=>[entry.slug,[]]));
 if(ordered.length<2)return recommendations;
 // A route through every property makes the first (mobile) recommendation
 // continue to new stays before it repeats. Prefer similar unvisited stays.
 const route=[ordered[0]],remaining=ordered.slice(1);
 while(remaining.length){
  const current=route[route.length-1];
  remaining.sort((a,b)=>relevance(current,b)-relevance(current,a)||tieBreak(current,a)-tieBreak(current,b)||a.slug.localeCompare(b.slug));
  route.push(remaining.shift());
 }
 route.forEach((entry,index)=>recommendations.get(entry.slug).push(route[(index+1)%route.length]));
 // The second desktop suggestion stays relevant, spreads exposure across
 // the catalogue, and cannot point directly back along either suggestion.
 const secondUses=new Map(ordered.map(entry=>[entry.slug,0]));
 for(const current of ordered){
  const first=recommendations.get(current.slug)[0];
  const candidates=ordered.filter(entry=>entry.slug!==current.slug&&entry.slug!==first.slug&&!recommendations.get(entry.slug).some(e=>e.slug===current.slug));
  const available=candidates.filter(entry=>secondUses.get(entry.slug)<2);
  const pool=available.length?available:candidates;
  pool.sort((a,b)=>(relevance(current,b)-secondUses.get(b.slug)*2)-(relevance(current,a)-secondUses.get(a.slug)*2)||tieBreak(current,a)-tieBreak(current,b)||a.slug.localeCompare(b.slug));
  if(pool.length){recommendations.get(current.slug).push(pool[0]);secondUses.set(pool[0].slug,secondUses.get(pool[0].slug)+1);}
 }
 return recommendations;
};
