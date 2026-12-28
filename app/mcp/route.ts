import { identity,readState,addConcepts,markConcept } from "../../lib/store";
import { queue } from "../../lib/learning";
export const dynamic="force-dynamic";
const string={type:"string"};
const conceptSchema={type:"object",required:["title","domain","module","question","answer","explanation","example","exercise","solution"],properties:{title:string,domain:string,module:string,level:{type:"integer",enum:[1,2,3]},question:string,answer:string,explanation:string,example:string,exercise:string,solution:string,diagram:{type:"string",enum:["model","training","neuron","gradient","regression","attention","transformer","dns","feedback","trig","supply"]},prerequisites:{type:"array",items:string}}};
const tools=[
 {name:"learning_overview",description:"Read the authenticated learner's review queue, subjects and learned concept titles. Use this before creating new material to avoid duplicates.",inputSchema:{type:"object",properties:{query:string},additionalProperties:false}},
 {name:"add_concepts",description:"Add first-principles learning cards to the authenticated user's spaced repetition library. Write accurate original recall questions, explanations, examples, exercises and solutions. Start with foundational concepts; use prerequisite IDs when relevant. Only call when the user asks to add content.",inputSchema:{type:"object",required:["concepts"],properties:{concepts:{type:"array",minItems:1,maxItems:40,items:conceptSchema}},additionalProperties:false}},
 {name:"prioritize_concept",description:"Mark an existing concept for priority review or clear its mark.",inputSchema:{type:"object",required:["id","marked"],properties:{id:string,marked:{type:"boolean"}},additionalProperties:false}}
];
export async function POST(req:Request){
 let body:{id?:unknown;method?:string;params?:{protocolVersion?:string;name?:string;arguments?:Record<string,unknown>}};
 try{body=await req.json();if(!body||typeof body!=="object")throw Error()}catch{return Response.json({jsonrpc:"2.0",id:null,error:{code:-32700,message:"Invalid JSON"}})}
 const id=body.id??null;const rpc=(result:unknown)=>Response.json({jsonrpc:"2.0",id,result});
 if(body.method==="server/discover")return rpc({supportedVersions:["2026-07-28"],capabilities:{tools:{}}});
 if(body.method==="initialize")return rpc({protocolVersion:body.params?.protocolVersion||"2025-03-26",capabilities:{tools:{}},serverInfo:{name:"Anki First Principles",version:"1.0.0"}});
 if(body.method==="notifications/initialized")return new Response(null,{status:202});
 if(body.method==="ping")return rpc({});
 if(body.method==="tools/list")return rpc({tools});
 if(body.method!=="tools/call")return Response.json({jsonrpc:"2.0",id,error:{code:-32601,message:"Unknown method"}});
 const user=identity(req);
 function content(value:unknown,isError=false){return rpc({content:[{type:"text",text:typeof value==="string"?value:JSON.stringify(value)}],isError})}
 if(!user)return content("Authenticated user required",true);
 try{const a=body.params?.arguments??{};switch(body.params?.name){
  case "learning_overview":{const {items,history}=await readState(user);const q=String(a.query??"").toLowerCase();return content({total:items.length,due:queue(items).length,reviews:history.length,concepts:items.filter(i=>!q||[i.title,i.domain,i.module].join(" ").toLowerCase().includes(q)).map(i=>({id:i.id,title:i.title,domain:i.domain,module:i.module,level:i.level,due:i.schedule.due,marked:i.schedule.marked,reps:i.schedule.reps}))})}
  case "add_concepts":{const items=await addConcepts(user,a.concepts);return content({added:items.length,concepts:items.map(i=>({id:i.id,title:i.title,domain:i.domain}))})}
  case "prioritize_concept":{if(typeof a.id!=="string")throw Error("Missing concept ID");if(typeof a.marked!=="boolean")throw Error("marked must be boolean");const item=await markConcept(user,a.id,a.marked);return content({id:item.id,title:item.title,marked:item.schedule.marked,due:item.schedule.due})}
  default:return content("Unknown tool",true)
 }}catch(e){return content(e instanceof Error?e.message:"Operation failed",true)}
}
