import { spawn, execFileSync } from "node:child_process";
import assert from "node:assert/strict";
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
const args = [
  "exec",
  "-i",
  db,
  "psql",
  "-XAtq",
  "-U",
  "supabase_admin",
  "-d",
  "postgres",
  "-v",
  "ON_ERROR_STOP=1",
];
const sql = (input) =>
  execFileSync("podman", args, { input, encoding: "utf8" }).trim();
const target = sql(
  "select target from makeup_requests where state='pending' group by target having count(*)=2 and bool_and(state='pending') order by min(created_at) desc limit 1",
);
assert.match(target, /^[0-9a-f-]{36}$/);
const owner = sql(
  `select profile_id from provider_memberships p join campus_students s on s.org=p.provider_id join makeup_requests q on q.student=s.id where q.target='${target}' and p.role='owner' limit 1`,
);
const as = (user, query) =>
  `begin;set local request.jwt.claim.sub='${user}';${query};commit;`;
const rows = sql(
  `select id,applicant from makeup_requests where target='${target}' and state='pending'`,
)
  .split("\n")
  .map((x) => x.split("|"));
sql(
  as(
    owner,
    `select review_batch('approve',(select jsonb_agg(jsonb_build_object('student',student,'id',id)) from makeup_requests where target='${target}' and state='pending'))`,
  ),
);
async function race(jobs) {
  const end = Date.now() + 4000;
  const results = await Promise.all(
    jobs.map(
      ([user, kind, id]) =>
        new Promise((resolve) => {
          const child = spawn("podman", args);
          let err = "";
          child.stderr.on("data", (b) => (err += b));
          child.stdout.resume();
          child.on("close", (code) =>
            resolve(
              code === 0
                ? "ok"
                : err.includes("Refresh availability") ||
                    err.includes("query returned no rows")
                  ? "blocked"
                  : "unexpected",
            ),
          );
          child.stdin.end(
            as(
              user,
              `select pg_sleep(greatest(0,${end}/1000.0-extract(epoch from clock_timestamp()))::float8);select exchange_action('${kind}','${id}','{}');select pg_sleep(0.4)`,
            ),
          );
        }),
    ),
  );
  assert.deepEqual(results.sort(), ["blocked", "ok"]);
}
await race(rows.map(([id, user]) => [user, "book", id]));
const id = sql(
  `select id from makeup_requests where target='${target}' and state='booked'`,
);
assert.equal(
  sql(
    `select count(*) from campus_entries e join makeup_requests q on q.student=e.student and q.target=e.slot and q.state='booked' where slot='${target}'`,
  ),
  "1",
);
assert.equal(
  sql(
    `select count(*) from makeup_requests q join campus_entries e on e.slot=q.source and e.student=q.student where q.target='${target}' and q.state='approved'`,
  ),
  "1",
);
sql(
  `update occurrences set starts_at=now()-interval '2 days',ends_at=now()-interval '2 days'+interval '60 minutes' where id='${target}'`,
);
await race([
  [owner, "present", id],
  [owner, "present", id],
]);
assert.equal(
  sql(`select count(*) from campus_log where slot='${target}' and delta=-1`),
  "1",
);
console.log(
  "PASS simultaneous confirmations, loser retains booking, simultaneous check-ins charge once",
);
