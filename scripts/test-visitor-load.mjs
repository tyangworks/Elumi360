import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const db = "elumi-enroll-db";
assert.equal(process.env.MERCHANT_LOCAL_TEST, "isolated");
assert.equal(
  execFileSync(
    "podman",
    ["inspect", "--format", "{{.HostConfig.NetworkMode}}", db],
    { encoding: "utf8" },
  ).trim(),
  "none",
);
const run = (args, input) =>
  execFileSync("podman", ["exec", "-i", db, ...args], {
    input,
    encoding: "utf8",
    timeout: 550000,
  }).trim();
const sql = (input) =>
  run(
    [
      "psql",
      "-XAtq",
      "-U",
      "supabase_admin",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    input,
  );
const ns = "bench_" + randomUUID().replaceAll("-", "");
const multi = process.env.MULTI_ORG === "1";
sql(`begin;
create schema ${ns};
create table ${ns}.jobs(client int primary key, request uuid unique);
create table ${ns}.results(ok boolean);
do $seed$
declare multi boolean:=${multi}; identities uuid[]; prog uuid; r public.campus_students; site uuid; group_id uuid; target_id uuid; original_id uuid; src uuid; aid uuid; sid uuid; kid uuid; boss uuid; applicant_id uuid; label_id text; token uuid; req uuid; moment timestamptz:=date_trunc('day',now())+interval '26 days 15 hours'+make_interval(hours=>(select count(*)::int from pg_namespace where nspname like 'bench_%'));
begin
 select array_agg(id order by (email like '%-parent@example.org' or email like '%-other@example.org') desc,id) into identities from auth.users where email like 'claim-check-%@example.org';
 if multi and cardinality(identities)<6 then raise exception 'Run six-account journey first';end if;
 for grp in 0..(case when multi then 1 else 0 end) loop
 if multi then
 boss:=identities[grp+1];r.org:=gen_random_uuid();r.class_id:=gen_random_uuid();r.campus:=gen_random_uuid();site:=gen_random_uuid();group_id:=gen_random_uuid();prog:=gen_random_uuid();
 insert into providers(id,slug,name,status) values(r.org,'test-'||r.org,'Pressure '||grp,'active');
 insert into provider_memberships(provider_id,profile_id,role) values(r.org,boss,'owner');
 insert into locations(id,provider_id,name) values(r.campus,r.org,'First'),(site,r.org,'Second');
 insert into programs(id,provider_id,activity_category_id,slug,title_en,title_zh,status) values(prog,r.org,(select id from activity_categories limit 1),'test-'||prog,'Music','Music','published');
 insert into sessions(id,program_id,slug,title_en,title_zh,status) values(r.class_id,prog,'test-'||r.class_id,'A','A','published'),(group_id,prog,'test-'||group_id,'B','B','published');
 insert into session_locations(session_id,location_id) values(r.class_id,r.campus),(group_id,site);
 else
 select s.* into strict r from campus_students s join credit_reviews x on x.student=s.id where x.decision='accepted' order by x.created_at desc limit 1;
 select profile_id into strict boss from provider_memberships where provider_id=r.org and role='owner';
 select l.location_id,l.session_id into strict site,group_id from session_locations l join sessions cl on cl.id=l.session_id where l.location_id<>r.campus and cl.program_id=(select program_id from sessions where id=r.class_id) limit 1;
 select child into strict kid from campus_people where id=r.person;
 select profile_id into strict applicant_id from family_children where id=kid;
 end if;
 perform set_config('request.jwt.claim.sub',boss::text,true);
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) values(r.class_id,r.campus,moment-interval '5 days',moment-interval '5 days'+interval '1 hour','America/Toronto') returning id into original_id;
 update occurrences set status='cancelled',cancellation_reason='Load' where id=original_id;
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) values(r.class_id,r.campus,moment-interval '2 days',moment-interval '2 days'+interval '1 hour','America/Toronto') returning id into src;
 insert into campus_closures(original,replacement,reason,operator) values(original_id,src,'Load',boss);
 insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) values(group_id,site,moment,moment+interval '1 hour','America/Toronto') returning id into target_id;
 insert into occurrence_inventory(occurrence_id,capacity,reserved_count) values(src,50,50),(target_id,1,1);
 if not multi then insert into campus_options(student,slot,charge_absent) values(r.id,target_id,false);end if;
 for i in 0..(case when multi then 24 else 49 end) loop
 if multi then applicant_id:=identities[3+grp*2+(i%2)];end if;
 label_id:=left('${ns}',18)||i;
 insert into family_children(profile_id,display_name) values(applicant_id,label_id) returning id into kid;
 aid:=gen_random_uuid();
 insert into campus_people(id,org,code,child,recipient) values(aid,r.org,label_id,kid,applicant_id);
 insert into campus_students(org,code,campus,class_id,person,label,credits) values(r.org,label_id,r.campus,r.class_id,aid,label_id,2) returning id into sid;
 if multi and i=0 then insert into campus_options(student,slot,charge_absent) values(sid,target_id,false);end if;
 insert into campus_entries(student,slot,charge_absent) values(sid,src,false) returning revision into token;
 perform set_config('request.jwt.claim.sub',applicant_id::text,true);
 perform exchange_action('apply',sid,jsonb_build_object('slot',src,'target',target_id,'time',moment,'version',token));
 select id into strict req from makeup_requests where student=sid;
 perform set_config('request.jwt.claim.sub',boss::text,true);
 perform exchange_action('approve',req,'{}');
 insert into ${ns}.jobs values(i+grp*25,req);
 end loop;
 if multi then perform set_config('request.jwt.claim.sub',identities[2-grp]::text,true);if jsonb_array_length(register_data(target_id,1)->'slots')<>0 then raise exception 'Other organization access';end if;end if;
 end loop;
end $seed$;
create function ${ns}.compete(idx int) returns void language plpgsql as $race$
declare q public.makeup_requests;
begin
 select x.* into strict q from ${ns}.jobs j join makeup_requests x on x.id=j.request where j.client=idx;
 perform set_config('request.jwt.claim.sub',q.applicant::text,true);
 begin
 perform exchange_action('book',q.id,'{}');
 insert into ${ns}.results values(true);
 exception when sqlstate 'P0031' then insert into ${ns}.results values(false);end;
end $race$;
commit;`);
const soak = multi && process.env.REGISTER_SOAK === "1";
if (soak) {
  // Close a database connection with an open, successfully written booking.
  sql("begin;select " + ns + ".compete(0);\\q\n");
  assert.equal(sql("select count(*) from " + ns + ".results"), "0");
  assert.equal(
    sql(
      "select count(*) from " +
        ns +
        ".jobs j join makeup_requests q on j.request=q.id where q.state='approved'",
    ),
    "50",
  );
  console.log("PASS disconnected transaction rolled back before retry");
  sql(`create function ${ns}.check_scope(idx int) returns void language plpgsql as $scope$
 declare q public.makeup_requests;wrong uuid;
 begin
 select x.* into strict q from ${ns}.jobs j join makeup_requests x on x.id=j.request where j.client=idx;
 perform set_config('request.jwt.claim.sub',q.reviewer::text,true);
 if jsonb_array_length(work_register(q.source,1,'all','')->'rows')<>21 then raise exception 'Roster page';end if;
 select target into wrong from ${ns}.jobs j join makeup_requests x on x.id=j.request where j.client=(idx+25)%50;
 if jsonb_array_length(work_register(wrong,1,'all','')->'slots')<>0 then raise exception 'Cross-org leak';end if;
 end $scope$;`);
}
const stats = run(
  [
    "pgbench",
    "-U",
    "supabase_admin",
    "-n",
    "-c",
    "50",
    "-j",
    "4",
    ...(soak ? ["-T", "300", "-R", "120"] : ["-t", "20"]),
    "-f",
    "-",
    "postgres",
  ],
  "select " +
    ns +
    ".compete(:client_id);\n" +
    (soak ? "select " + ns + ".check_scope(:client_id);\n" : ""),
);
console.log(
  stats
    .split("\n")
    .filter((line) => /processed|failed|latency|tps =/.test(line))
    .join("\n"),
);
if (soak) assert.match(stats, /number of failed transactions:\s*0\b/);
const [attempts, success] = sql(
  `select count(*),count(*) filter(where ok) from ${ns}.results`,
)
  .split("|")
  .map(Number);
assert.equal(success, multi ? 2 : 1);
assert.ok(soak ? attempts >= 1000 : attempts === 1000);
assert.equal(
  sql(
    `select count(distinct target) from ${ns}.jobs j join makeup_requests q on q.id=j.request where q.state='booked'`,
  ),
  success,
);
assert.equal(
  sql(
    `select count(*) filter(where a.student is not null),count(*) filter(where b.student is not null),sum(s.credits) from ${ns}.jobs j join makeup_requests q on q.id=j.request join campus_students s on s.id=q.student left join campus_entries a on a.student=q.student and a.slot=q.target left join campus_entries b on b.student=q.student and b.slot=q.source`,
  ),
  multi ? "2|48|100" : "1|49|100",
);
console.log(
  multi
    ? "PASS two orgs, four applicants, two owners, 50 clients, " +
        attempts +
        " attempts, 2 bookings, 48 preserved, no debit"
    : "PASS 50 clients, 1000 attempts, one booking, 49 preserved, no debit",
);
