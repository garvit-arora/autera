import { z } from "zod";
import { database } from "@autera/database";
import { readSession } from "@/lib/session";
import { apiError } from "@/lib/http";

const Schema = z.object({ organizationId: z.string().uuid(), targetVersionId: z.string().uuid(), action: z.enum(["promote", "rollback"]), reason: z.string().trim().min(10).max(1000) });
export async function POST(request: Request) {
  try {
    const session=await readSession(); if(!session) return Response.json({error:{code:"unauthorized",message:"Sign in required"}},{status:401});
    const input=Schema.parse(await request.json()); const sql=database();
    const result=await sql.begin(async transaction=>{
      const [membership]=await transaction<Array<{role:string}>>`SELECT role FROM organization_memberships WHERE organization_id=${input.organizationId} AND user_id=${session.userId} FOR SHARE`;
      if(!membership||!["owner","administrator"].includes(membership.role)) throw new Error("Factory promotion requires owner or administrator authorization");
      const [active]=await transaction<Array<{id:string;parent_id:string|null}>>`SELECT id,parent_id FROM factory_versions WHERE organization_id=${input.organizationId} AND status='active' FOR UPDATE`;
      const [target]=await transaction<Array<{id:string;status:string}>>`SELECT id,status FROM factory_versions WHERE id=${input.targetVersionId} AND organization_id=${input.organizationId} FOR UPDATE`;
      if(!active||!target) throw new Error("Active or target factory version was not found");
      if(input.action==="rollback"&&active.parent_id!==target.id) throw new Error("Rollback target must be the active version's direct parent");
      if(input.action==="promote") {
        if(target.status!=="candidate") throw new Error("Only a candidate factory version can be promoted");
        const [evidence]=await transaction<Array<{id:string}>>`SELECT id FROM experiments WHERE organization_id=${input.organizationId} AND candidate_version_id=${target.id} AND status IN ('candidate_accepted','canary') AND decision='accept' LIMIT 1`;
        if(!evidence) throw new Error("Candidate lacks an accepted experiment decision");
      }
      await transaction`UPDATE factory_versions SET status='retired' WHERE id=${active.id}`;
      await transaction`UPDATE factory_versions SET status='active' WHERE id=${target.id}`;
      await transaction`INSERT INTO audit_events (organization_id,actor_type,actor_id,action,target_type,target_id,decision,payload,trace_id) VALUES (${input.organizationId},'user',${session.userId},${`factory.${input.action}`},'factory_version',${target.id},'allowed',${transaction.json({reason:input.reason,previousVersionId:active.id})},gen_random_uuid())`;
      return {previousVersionId:active.id,activeVersionId:target.id};
    });
    return Response.json(result);
  } catch(error){return apiError(error);}
}
