import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import { fixture, sql, button, browser, email } from "./campus-fixture.mjs";
let step = "setup";
try {
  const {
    owner,
    parent,
    other: teacher,
    north,
    a,
    org,
    code,
  } = await fixture();
  const slot = sql(`begin;
do $seed$
declare inv uuid; boss uuid; worker uuid; family uuid; kid uuid; lesson uuid;
begin
select id into boss from auth.users where email='${email("owner")}';
select id into worker from auth.users where email='${email("other")}';
select id into family from auth.users where email='${email("parent")}';
select id into strict kid from family_children where profile_id=family;
perform set_config('request.jwt.claim.sub',boss::text,true);
insert into provider_invitations(provider_id,email,token,status,invited_by_profile_id,teacher_location_id) values('${org}','${email("other")}',gen_random_uuid()::text,'pending',boss,'${north}') returning id into inv;
perform set_config('request.jwt.claim.sub',worker::text,true);
perform accept_provider_invitation((select token from provider_invitations where id=inv));
perform set_config('request.jwt.claim.sub',boss::text,true);
insert into class_leads values('${a}','${north}',inv);
insert into occurrences(session_id,location_id,starts_at,ends_at,timezone) values('${a}','${north}',date_trunc('day',now(),'America/Toronto'),date_trunc('day',now(),'America/Toronto')+interval '1 hour','America/Toronto') returning id into lesson;
with people as (insert into campus_people(id,org,code,child,recipient) select gen_random_uuid(),'${org}',case when i=252 then '${code}' else 'S'||i||'${code}' end,case when i=252 then kid end,case when i=252 then family end from generate_series(1,252) i returning id,code),
students as (insert into campus_students(org,campus,class_id,person,code,label,credits) select '${org}','${north}','${a}',id,code,case when code in ('${code}','S251${code}') then 'Z Group '||code else 'Student '||code end,6 from people returning id)
insert into campus_entries(student,slot,charge_absent) select id,lesson,false from students;
insert into campus_log(student,campus,class_id,actor,action,delta)
select id,campus,class_id,boss,'import',credits from campus_students where org='${org}';
end $seed$;
select id from occurrences where session_id='${a}';commit;`);
  const balance = () =>
    sql(
      `select s.credits from campus_students s where s.org='${org}' and s.code='${code}'
       and s.credits=(select sum(delta) from campus_log where student=s.id)`,
    );
  await teacher.setViewportSize({ width: 375, height: 812 });
  async function open(p, view) {
    await p.goto("/provider/teaching");
    const root = p.locator("[data-register]");
    await root.locator("summary").click();
    await button(root, view).click();
    await root.locator('[data-lesson="' + slot + '"]').click();
    await root.locator("input[name=q]").waitFor();
    return root;
  }
  step = "today and batch";
  const root = await open(teacher, "Today");
  await expect(root.locator("article")).toHaveCount(20);
  async function search(text, count) {
    await root.locator("input[name=q]").fill(text);
    await button(root, "Search").click();
    await expect(root.locator("article")).toHaveCount(count);
  }
  await search("Z Group", 2);
  await button(root, "Select unmarked").click();
  await button(root, "Late (2)").click();
  await expect(root).toContainText("Saved 2");
  assert.equal(balance(), "5");
  step = "exact search and correction";
  await search(code, 1);
  const fix = root.locator("[data-fix]");
  await fix.locator("summary").click();
  await fix.locator("select").selectOption("unmarked");
  await fix.locator("input[name=reason]").fill("Wrong roll entry");
  await button(fix, "Request correction").click();
  await expect(root).toContainText("Pending");
  const desk = await open(owner, "Corrections");
  await button(desk, "Corrections").click();
  await button(desk, "Approve correction").click();
  await expect(desk).toContainText("Review updated");
  assert.equal(balance(), "6");
  await button(root, "Refresh").click();
  await root.locator("input[type=checkbox]").check();
  await button(root, "Present (1)").click();
  await expect(root).toContainText("Saved 1");
  assert.equal(balance(), "5");
  assert.ok(
    await teacher.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log("PASS today, 252 students, 375px search, 6-5-6-5");
  step = "feedback";
  await root.locator("textarea").fill("Good timing. Practice slowly.");
  await button(root, "Send feedback").click();
  await expect(root).toContainText("Good timing");
  await parent.goto("/account/family");
  const info = parent.locator("#progress");
  await info.locator("summary").click();
  await button(info, "Acknowledge feedback").click();
  await expect(info).toContainText("Feedback acknowledged");
  async function reply(scope, text) {
    const thread = scope.locator("[data-thread]").first();
    await thread.locator("summary").click();
    await thread.locator("textarea").fill(text);
    if (scope === root) {
      await teacher.route(
        "**/provider/teaching",
        (route) => route.abort("failed"),
        { times: 1 },
      );
      await button(thread, "Send reply").click();
      await expect(thread.getByRole("alert")).toBeVisible({ timeout: 10000 });
      await expect(thread.locator("textarea")).toHaveValue(text);
    }
    await button(thread, "Send reply").click();
    // A controlled textarea also contains the draft before persistence.
    await expect(thread.locator("textarea")).toHaveValue("");
    await expect(
      thread.locator("div > p").filter({ hasText: text }),
    ).toHaveCount(1);
    return thread;
  }
  step = "reply";
  const family = await reply(info, "How many times?");
  const chat = await reply(root, "Twice each day.");
  await expect(chat).toContainText("How many times?");
  await button(family, "Refresh replies").click();
  await expect(family).toContainText("Twice each day.");
  const growth = parent.locator("[data-growth]");
  await growth.locator("summary").click();
  await expect(growth).toContainText("Good timing");
  await expect(growth).toContainText("Attended 1");
  console.log("PASS feedback, acknowledgement, both replies and growth");
} catch (e) {
  console.error(step, e.message.slice(0, 320));
  process.exitCode = 1;
} finally {
  await browser.close();
}
