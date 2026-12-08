import { createHash } from "node:crypto";
import { z } from "zod";
import { database } from "@autera/database";
import { verifyHmacSha256 } from "@autera/security";
import { apiError } from "@/lib/http";

const CallbackSchema=z.object({callbackId:z.string().min(8).max(200),jobId:z.string().uuid(),workerId:z.string().min(1).max(200),status:z.enum(["completed","failed"]),error:z.string().max(4000).optional(),events:z.array(z.object({id:z.string().uuid(),eventType:z.string().min(1).max(100),payload:z.record(z.string(),z.unknown())})).max(1000).default([])});
export async function POST(request:Request){
  try{
    const secret=process.env.WORKER_CALLBACK_SECRET;if(!secret)return Response.json({error:{code:"worker_unconfigured",message:"Worker callback secret is not configured"}},{status:503});
    const raw=await request.text();if(!verifyHmacSha256(raw,request.headers.get("x-autera-signature"),secret))return Response.json({error:{code:"invalid_signature",message:"Worker callback signature is invalid"}},{status:401});
    const input=CallbackSchema.parse(JSON.parse(raw));const sql=database();let duplicate=false;
    await sql.begin(async transaction=>{
      const inserted=await transaction<Array<{callback_id:string}>>`INSERT INTO worker_callbacks(callback_id,job_id,payload_hash) VALUES (${input.callbackId},${input.jobId},${createHash("sha256").update(raw).digest("hex")}) ON CONFLICT DO NOTHING RETURNING callback_id`;
      if(!inserted.length){duplicate=true;return;}
      const [job]=await transaction<Array<{organization_id:string;task_id:string|null;lease_owner:string|null;attempt_count:number;maximum_attempts:number;factory_version_id:string|null;trace_id:string}>>`SELECT j.organization_id,j.task_id,j.lease_owner,j.attempt_count,j.maximum_attempts,t.factory_version_id,COALESCE(s.trace_id,gen_random_uuid())::text trace_id FROM jobs j LEFT JOIN tasks t ON t.id=j.task_id LEFT JOIN agent_sessions s ON s.task_id=j.task_id AND s.status='running' WHERE j.id=${input.jobId} FOR UPDATE OF j`;
      if(!job||job.lease_owner!==input.workerId)throw new Error("Callback does not match the active job lease");
      for(const event of input.events)await transaction`INSERT INTO execution_events(id,organization_id,trace_id,task_id,factory_version_id,event_type,payload) VALUES (${event.id},${job.organization_id},${job.trace_id},${job.task_id},${job.factory_version_id},${event.eventType},${JSON.stringify(event.payload)}::jsonb) ON CONFLICT(id) DO NOTHING`;
      if(input.status==="completed")await transaction`UPDATE jobs SET status='completed',lease_owner=NULL,lease_expires_at=NULL,updated_at=now() WHERE id=${input.jobId}`;
      else await transaction`UPDATE jobs SET status=CASE WHEN attempt_count>=maximum_attempts THEN 'dead_letter'::job_status ELSE 'pending'::job_status END,scheduled_at=now()+(LEAST(300,power(2,attempt_count))*interval '1 second'),lease_owner=NULL,lease_expires_at=NULL,last_error=${input.error??"Worker reported failure"},updated_at=now() WHERE id=${input.jobId}`;
    });
    return Response.json({accepted:true,duplicate},{status:duplicate?200:202});
  }catch(error){return apiError(error);}
}
