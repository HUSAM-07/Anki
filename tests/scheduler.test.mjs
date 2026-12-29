import assert from "node:assert/strict";
import { domains, seeds, newSchedule, schedule, queue, validateConcept } from "../lib/learning.ts";
const now=1760000000000;
const a=newSchedule();
const results=["again","hard","good","easy"].map(x=>schedule(a,x,now));
assert.deepEqual(results.map(x=>x.due-now),[600000,21600000,86400000,345600000]);
assert.equal(schedule(results[2],"good",now).interval,3);
assert.equal(results[0].lapses,1);
assert.equal(seeds.length,576);
const ids=new Set(seeds.map(c=>c.id));
assert.equal(ids.size,seeds.length);
for(const card of seeds) {
  assert.doesNotThrow(()=>validateConcept(card));
  assert(domains.some(d=>d.name===card.domain));
  for(const prerequisite of card.prerequisites??[]) assert(ids.has(prerequisite),prerequisite);
}
assert.ok(seeds.every(c=>c.answer&&c.exercise&&c.solution&&c.explanation));
const q=queue([{...seeds[0],schedule:a},{...seeds[1],schedule:{...a,marked:true}}],now);
assert.equal(q[0].id,seeds[1].id);
assert.equal(queue([{...seeds[2],schedule:results[2]}],now).length,0);
assert.throws(()=>validateConcept({title:"oops"}));
assert.ok(validateConcept(seeds[0]).id);
console.log(`Scheduler, priorities, validation, and ${seeds.length} concept records verified.`);
