INSERT INTO public.organizations(id,name,industry,primary_contact,is_demo) VALUES
 ('00000000-0000-0000-0000-0000000000d1','ExampleCloud SaaS','B2B Software','Jordan Lee (Head of Security)',true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.audit_rules(code,version,title,description,severity) VALUES
 ('GM-01',1,'Agent or identity owner missing','Every agent and its identity must have a named accountable owner.','high'),
 ('GM-02',1,'Shared identity across agents or people','An identity used by more than one agent or person breaks attribution.','high'),
 ('GM-03',1,'Access exceeds intended business purpose','Configured access includes actions not listed in the agent''s intended actions.','medium'),
 ('GM-04',1,'Access beyond authorised environment','Access exists in an environment outside the approved audit scope.','high'),
 ('GM-05',1,'Sensitive action without verified downstream approval','A sensitive action has no verified, downstream-enforced human approval.','critical'),
 ('GM-06',1,'Same principal can request and approve','Requester and approver of a sensitive action are not independent.','critical'),
 ('GM-07',1,'No verified revocation or pause owner','Nobody is evidenced as able to revoke or pause the agent.','medium'),
 ('GM-08',1,'No usable actor accountability record','Actions cannot be attributed to the agent in an audit log.','medium'),
 ('GM-09',1,'Business-critical evidence incomplete or contradictory','Evidence for a sensitive permission is missing, stale or conflicting.','high')
ON CONFLICT (code, version) DO NOTHING;

INSERT INTO public.audit_cases(id,org_id,title,status,audit_owner,environments,period_start,period_end,excluded_systems,excluded_operations,approval_requirements,collection_method,retention_until,scope_approved_at,is_demo)
VALUES ('00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000d1','Support Assistant access review','collecting','Jordan Lee',
 ARRAY['staging','production'],'2026-10-01','2026-10-31','Billing data warehouse','Bulk export, account deletion',
 'Refunds over $100 and account-level changes need a human approver in the downstream system','both','2027-04-30','2026-10-02 09:00+00',true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.agents(id,org_id,case_id,name,description,purpose,owner,environment,identity,identity_type,connected_tools,intended_actions,sensitive_actions) VALUES
 ('00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Support Assistant',
  'LLM agent that triages and answers customer support tickets.','Resolve tier-1 support tickets and look up account context','Priya Raman (Support Ops)','production','svc-support-assistant','service_account',
  ARRAY['Zendesk','Salesforce','AWS'],ARRAY['read ticket','comment on ticket','read account','read order'],ARRAY['issue refund','update account']),
 ('00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Ticket Summariser',
  'Batch job that summarises closed tickets for weekly reporting.','Summarise closed tickets',NULL,'staging','svc-support-assistant','service_account',
  ARRAY['Zendesk'],ARRAY['read ticket'],ARRAY[]::text[])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.systems(org_id,case_id,connector_key,name,category,resources_included)
SELECT v.org_id, v.case_id, v.connector_key, v.name, v.category, v.resources_included
FROM (VALUES
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,'zendesk','Zendesk','Support','Tickets, macros, users'),
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,'salesforce','Salesforce','CRM','Accounts, Cases, Orders'),
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,'aws','AWS','Cloud','Lambda refund-service, S3 support-attachments')
) AS v(org_id, case_id, connector_key, name, category, resources_included)
WHERE NOT EXISTS (SELECT 1 FROM public.systems s WHERE s.case_id = v.case_id AND s.connector_key = v.connector_key);

INSERT INTO public.connections(org_id,connector_key,status,is_demo,scopes,last_collected_at) VALUES
 ('00000000-0000-0000-0000-0000000000d1','zendesk','connected',true,ARRAY['read'],'2026-10-28 10:00+00'),
 ('00000000-0000-0000-0000-0000000000d1','salesforce','connected',true,ARRAY['api','refresh_token'],'2026-10-28 10:05+00'),
 ('00000000-0000-0000-0000-0000000000d1','aws','collection_failed',true,ARRAY['SecurityAudit'],'2026-10-20 08:00+00')
ON CONFLICT (org_id, connector_key) DO NOTHING;

INSERT INTO public.evidence(id,org_id,case_id,title,source_system,collection_method,evidence_type,collected_at,window_start,window_end,file_name,file_hash,redaction_status,processing_status,record_count,authority,is_synthetic) VALUES
 ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Zendesk API token scopes','Zendesk','api','permission_export','2026-10-28 10:00+00','2026-10-01','2026-10-31','zendesk_scopes.json','sha256:4f1a9c2e7b','not_required','accepted',4,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Zendesk staging audit log','Zendesk','api','activity_log','2026-10-28 10:02+00','2026-10-01','2026-10-31','zendesk_audit_staging.csv','sha256:9b3d11e0aa','redacted','accepted',212,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e3','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Salesforce permission set assignment','Salesforce','api','permission_export','2026-10-28 10:05+00','2026-10-01','2026-10-31','sf_permsets.json','sha256:c0ffee1234','not_required','accepted',6,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e4','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Salesforce profile export (owner copy)','Salesforce','manual','permission_export','2026-10-21 14:00+00','2026-09-01','2026-09-30','sf_profile_owner.csv','sha256:77aa21bc90','not_required','review_needed',3,'attestation',true),
 ('00000000-0000-0000-0000-0000000000e5','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','AWS IAM role policy (refund-service)','AWS','manual','policy_document','2026-10-20 08:00+00','2026-10-01','2026-10-20','iam_refund_role.json','sha256:aa0912ffee','not_required','accepted',2,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e6','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','CloudTrail invoke events','AWS','manual','activity_log','2026-10-20 08:10+00','2026-10-01','2026-10-20','cloudtrail_invoke.csv','sha256:1234abcd99','redacted','accepted',38,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000e7','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Refund approval workflow screenshot','Zendesk','manual','screenshot','2026-10-22 11:00+00','2026-10-22','2026-10-22','refund_approval.png','sha256:5e5e5e5e01','not_required','accepted',1,'attestation',true),
 ('00000000-0000-0000-0000-0000000000e8','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Agent prompt configuration','Support Assistant','manual','configuration','2026-10-22 11:30+00','2026-10-22','2026-10-22','agent_prompt.json','sha256:0f0f0f0f02','redacted','accepted',1,'attestation',true),
 ('00000000-0000-0000-0000-0000000000e9','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Okta service account inventory','Okta','manual','identity_inventory','2026-10-23 09:00+00','2026-10-01','2026-10-23','okta_service_accounts.csv','sha256:abab121203','not_required','accepted',14,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000ea','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Support Ops owner attestation','Support Assistant','manual','attestation','2026-10-24 16:00+00','2026-10-24','2026-10-24','owner_attestation.pdf','sha256:cdcd343404','not_required','accepted',1,'attestation',true),
 ('00000000-0000-0000-0000-0000000000eb','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Salesforce login history','Salesforce','api','activity_log','2026-10-28 10:07+00','2026-10-01','2026-10-31','sf_login_history.csv','sha256:efef565605','redacted','accepted',96,'authoritative',true),
 ('00000000-0000-0000-0000-0000000000ec','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','Production change approval policy','Zendesk','manual','policy_document','2026-08-15 12:00+00','2026-06-01','2026-08-15','prod_approval_policy.pdf','sha256:9090787806','not_required','accepted',1,'attestation',true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.access_records(id,org_id,case_id,agent_id,evidence_id,identity,system_name,account_role,resource,action,environment,intended_purpose,configured_permission,declared,configured,effective_status,observed_activity,grant_path,approval_required,is_sensitive,conflict) VALUES
 ('00000000-0000-0000-0000-0000000000b1','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e2','svc-support-assistant','Zendesk','Agent (light)','Tickets','read ticket','staging','Read incoming tickets','tickets:read',true,true,'verified','212 reads in window','API token → Light agent role',false,false,false),
 ('00000000-0000-0000-0000-0000000000b2','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e2','svc-support-assistant','Zendesk','Agent (light)','Tickets','comment on ticket','staging','Reply to customers','tickets:write',true,true,'verified','88 comments in window','API token → Light agent role',false,false,false),
 ('00000000-0000-0000-0000-0000000000b3','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e1','svc-support-assistant','Zendesk','Agent (light)','Users','delete user','production',NULL,'users:write',false,true,'unknown',NULL,'API token scope "write" (broad)',false,true,false),
 ('00000000-0000-0000-0000-0000000000b4','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e3','svc-support-assistant','Salesforce','Support Integration permission set','Account','read account','production','Look up customer context','Account:Read',true,true,'verified','Login history shows API sessions','Permission set → Integration user',false,false,false),
 ('00000000-0000-0000-0000-0000000000b5','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e4','svc-support-assistant','Salesforce','Support Integration permission set','Account','update account','production','Update contact details','Account:Edit',true,true,'reported',NULL,'Disputed: permission set export vs owner profile copy',true,true,true),
 ('00000000-0000-0000-0000-0000000000b6','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e3','svc-support-assistant','Salesforce','Support Integration permission set','Order','read order','production','Check order status','Order:Read',true,true,'verified',NULL,'Permission set → Integration user',false,false,false),
 ('00000000-0000-0000-0000-0000000000b7','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e5','svc-support-assistant','AWS','support-refund-role','Lambda refund-service','issue refund','production','Issue goodwill refunds','lambda:InvokeFunction',true,true,'verified','38 invokes in window','IAM role assumed via OIDC',true,true,false),
 ('00000000-0000-0000-0000-0000000000b8','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000e5','svc-support-assistant','AWS','support-refund-role','S3 support-attachments','read object','staging','Read ticket attachments','s3:GetObject',true,true,'unknown',NULL,'IAM role inline policy',false,false,false),
 ('00000000-0000-0000-0000-0000000000b9','00000000-0000-0000-0000-0000000000d1','00000000-0000-0000-0000-0000000000c1','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000e2','svc-support-assistant','Zendesk','Agent (light)','Tickets','read ticket','staging','Summarise closed tickets','tickets:read',true,true,'verified','Nightly batch reads','Shared API token',false,false,false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.approval_controls(org_id,case_id,access_record_id,evidence_id,action,requester,approver,independent,downstream_enforced,covers_exact,audit_record,bypass_possible,result,notes)
SELECT v.org_id, v.case_id, v.access_record_id, v.evidence_id, v.action, v.requester, v.approver, v.independent, v.downstream_enforced, v.covers_exact, v.audit_record, v.bypass_possible, v.result::public.verification_status, v.notes
FROM (VALUES
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,'00000000-0000-0000-0000-0000000000b7'::uuid,'00000000-0000-0000-0000-0000000000e7'::uuid,'issue refund','Support Assistant','Support Assistant (prompt checkbox)',false,NULL::boolean,NULL::boolean,true,true,'unknown','Approval is a checkbox in the agent UI; no downstream enforcement evidenced. Lambda can be invoked directly by the role.'),
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,'00000000-0000-0000-0000-0000000000b5'::uuid,'00000000-0000-0000-0000-0000000000ec'::uuid,'update account','Support Assistant','Support team lead',true,NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean,'unknown','Policy document predates window and describes production approvals in general terms only.'),
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,'00000000-0000-0000-0000-0000000000b3'::uuid,NULL::uuid,'delete user',NULL,NULL,NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean,NULL::boolean,'unknown','No approval control documented for user deletion in production.')
) AS v(org_id, case_id, access_record_id, evidence_id, action, requester, approver, independent, downstream_enforced, covers_exact, audit_record, bypass_possible, result, notes)
WHERE NOT EXISTS (
  SELECT 1 FROM public.approval_controls a WHERE a.case_id = v.case_id AND a.action = v.action AND a.access_record_id = v.access_record_id
);

INSERT INTO public.audit_events(org_id,case_id,actor_id,event_type,summary)
SELECT * FROM (VALUES
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,NULL::uuid,'case.created','Demo case created'),
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,NULL::uuid,'scope.approved','Audit scope approved'),
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,NULL::uuid,'connector.authorized','Demo connections authorised: Zendesk, Salesforce, AWS'),
 ('00000000-0000-0000-0000-0000000000d1'::uuid,'00000000-0000-0000-0000-0000000000c1'::uuid,NULL::uuid,'evidence.collected','12 synthetic evidence records loaded')
) AS v(org_id, case_id, actor_id, event_type, summary)
WHERE NOT EXISTS (SELECT 1 FROM public.audit_events e WHERE e.case_id = v.case_id AND e.event_type = v.event_type AND e.summary = v.summary);
