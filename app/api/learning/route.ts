import { identity, readState, readProgress, addConcepts, markConcept, rateConcept } from "../../../lib/store";
import { generateDraft } from "../../../lib/generate";
export const dynamic="force-dynamic";
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store"}});
export async function GET(req: Request) {
  const user = identity(req);
  if (!user) return json({ error: "Sign in to sync your learning progress." }, 401);
  try {
    const progressOnly = new URL(req.url).searchParams.get("view") === "progress";
    return json(progressOnly ? await readProgress(user) : await readState(user));
  } catch (e) {
    console.error(e);
    return json({ error: "Unable to load your learning library." }, 500);
  }
}
export async function POST(req:Request){
 const user=identity(req);if(!user)return json({error:"Sign in to sync your learning progress."},401);
 const origin=req.headers.get("origin");if(origin&&origin!==new URL(req.url).origin)return json({error:"Cross-origin requests are not allowed."},403);
 let data: Record<string,unknown>;try{data=await req.json();if(!data||typeof data!=="object")throw Error()}catch{return json({error:"Invalid request"},400)}
 try{
  if(data.action==="generate")return generateDraft(user,data.topic);
  if(data.action==="add")return json({items:await addConcepts(user,data.concepts)});
  if(data.action==="mark"&&typeof data.id==="string"&&typeof data.marked==="boolean")return json({item:await markConcept(user,data.id,data.marked)});
  if(data.action==="rate"&&typeof data.id==="string"){
    const {rating}=data;
    if(rating!=="again"&&rating!=="hard"&&rating!=="good"&&rating!=="easy")return json({error:"Unknown rating."},400);
    return json(await rateConcept(user,data.id,rating));
  }
  return json({error:"Unknown action"},400)
 }catch(e){console.error(e);return json({error:e instanceof Error?e.message:"Request failed"},400)}
}
