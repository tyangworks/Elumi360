import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import {
  fixture,
  signup,
  sql,
  field,
  button,
  browser,
  email,
} from "./campus-fixture.mjs";
let step = "fixture";
try {
  const { owner, parent, other, north, south, c, a, b, org, code } =
    await fixture();
  const path = "/provider/campus?site=" + north + "&group=" + a;
  const duplicate = "DUP" + code;
  step = "seed scoped manager, verified family and drift";
  sql(`begin;
 do $test$
 declare principal uuid; manager uuid; family uuid; inv uuid;
 begin
 select id into strict principal from auth.users where email='${email("owner")}';
 select id into strict manager from auth.users where email='${email("other")}';
 select id into strict family from auth.users where email='${email("parent")}';
 perform set_config('request.jwt.claim.sub',principal::text,true);
 insert into provider_invitations(provider_id,email,token,status,invited_by_profile_id,accepted_by_profile_id,teacher_location_id)
 values('${org}','${email("other")}',gen_random_uuid()::text,'pending',principal,null,'${north}') returning id into inv;
 perform set_config('request.jwt.claim.sub',manager::text,true);
 perform accept_provider_invitation((select token from provider_invitations where id=inv));
 perform set_config('request.jwt.claim.sub',principal::text,true);
 perform campus_change('${north}','${a}','grant',jsonb_build_object('id',inv));
 perform campus_change('${north}','${a}','import',jsonb_build_array(jsonb_build_object('code','${code}','label','Learner','credits',4),jsonb_build_object('code','Q${code}','label','Queue learner','credits',4)));
 perform campus_change('${north}','${b}','import',jsonb_build_array(jsonb_build_object('code','${duplicate}','label','Learner','credits',8)));
 update campus_people u set recipient=c.profile_id,child=c.id from family_children c where u.org='${org}' and ((u.code='${code}' and c.profile_id=family) or (u.code='Q${code}' and c.profile_id=manager));
 update campus_students set credits=5 where org='${org}' and code='${code}';
 perform campus_change('${north}','${a}','schedule',jsonb_build_object('start',to_char(now()+interval '11 days','YYYY-MM-DD')||'T12:00','minutes',60));
 perform campus_change('${north}','${a}','schedule',jsonb_build_object('start',to_char(now()+interval '12 days','YYYY-MM-DD')||'T12:00','minutes',60));
 end $test$;commit;`);
  const student = (p) => p.locator('[data-code="' + code + '"]');
  async function open(p) {
    await p.goto(path);
    const el = student(p).locator("[data-controls]");
    await el.locator("summary").click();
    await expect(el).toContainText("Ledger", { timeout: 20000 });
    return el;
  }
  const controls = await open(owner);
  step = "compare, merge, verify access, undo";
  await field(controls, "evidence").fill("Family checked both class rosters");
  await button(controls, "Merge into this profile").click();
  const undo = controls.getByRole("button", { name: /Undo merge/ });
  await undo.waitFor();
  await parent.reload();
  await expect(parent.locator("#claims article")).toHaveCount(2);
  await undo.click();
  await button(controls, "Merge into this profile").waitFor();
  await parent.reload();
  await expect(parent.locator("#claims article")).toHaveCount(1);
  console.log("PASS matched identity, reversible merge");
  step = "reconciliation";
  await expect(field(controls, "delta")).toHaveValue("-1");
  async function center(p, tab) {
    await p.goto(path);
    const el = p.locator("[data-approvals]");
    await el.locator("summary").click();
    await button(el, tab).click();
    return el;
  }
  const issues = await center(owner, "Discrepancies");
  await field(issues, "reason").fill("Reconcile opening ledger");
  await button(issues, "Request reconciliation").click();
  await expect(issues).toContainText("Saved", { timeout: 20000 });
  await button(issues, "Pending reviews").click();
  await button(issues, "Withdraw").waitFor();
  await button(issues, "Remind reviewer").click();
  await expect(issues).toContainText("Processed 1", { timeout: 20000 });
  await expect(button(issues, "Approve")).toHaveCount(0);
  const pending = await center(other, "Pending reviews");
  await button(pending, "Approve").click();
  await expect(pending).toContainText("Saved", { timeout: 20000 });
  const lead = await open(other);
  await expect(lead).toContainText("Balance 4", { timeout: 20000 });
  step = "manual adjustment";
  await field(lead, "delta").fill("2");
  await field(lead, "reason").fill("Reviewed additional credits");
  await button(lead, "Request review").click();
  await button(lead, "Withdraw").waitFor();
  const approver = await open(owner);
  await button(approver, "Approve").click();
  await expect(approver).toContainText("Balance 6", { timeout: 20000 });
  console.log("PASS manager and owner approved reconciliation and adjustment");
  step = "optional grace";
  await owner.goto(path);
  await owner.getByText("Schedule imported class", { exact: true }).click();
  await field(owner, "start").fill(
    sql("select to_char(now()+interval '20 days','YYYY-MM-DD')||'T12:00'"),
  );
  await field(owner, "optional").check();
  await field(owner, "capacity").fill("1");
  await field(owner, "grace").fill("15");
  await button(owner, "Schedule class").click();
  const query =
    "select slot from campus_options co join campus_students s on s.id=co.student where s.code='" +
    code +
    "' and grace=15";
  await expect.poll(() => sql(query), { timeout: 20000 }).toBeTruthy();
  const slot = sql(query);
  async function show(p) {
    await p.goto("/account/family");
    const panel = p.locator("#claims [data-booking]");
    await panel.locator(":scope > summary").click();
    return panel;
  }
  const first = await show(parent);
  await button(first, "Book lesson").click();
  const held = first.locator('[data-booked="' + slot + '"]');
  await held.waitFor();
  const second = await show(other);
  await button(second, "Join waitlist").click();
  await button(second, "Leave waitlist").waitFor();
  await button(held, "Cancel booking").click();
  await expect(held).toHaveCount(0, { timeout: 20000 });
  const waiting = await show(other);
  await button(waiting, "Confirm seat").click();
  await waiting.locator('[data-booked="' + slot + '"]').waitFor();
  console.log("PASS timed offer confirmed");
  step = "close and replace";
  await owner.goto(path);
  const closure = owner.locator("[data-closures]");
  await closure.locator("summary").click();
  const boxes = closure.locator("input[type=checkbox]");
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await field(closure, "reason").fill("Studio closure");
  await field(closure, "days").fill("9");
  await button(closure, "Schedule replacements").click();
  await expect(closure).toContainText("No changes", { timeout: 20000 });
  const count =
    "select count(*) from campus_closures h join occurrences o on o.id=h.original where o.session_id='" +
    a +
    "'";
  assert.equal(sql(count), "0");
  await field(closure, "days").fill("7");
  await button(closure, "Schedule replacements").click();
  await expect(closure).toContainText("Replaced lessons 2", { timeout: 20000 });
  assert.equal(sql(count), "2");
  assert.equal(
    sql(
      "select count(*) from notifications n join auth.users u on u.id=n.profile_id where u.email='" +
        email("parent") +
        "' and body_en like '%Studio closure%'",
    ),
    "2",
  );
  step = "receipt and recommendation";
  await parent.goto("/account/notifications");
  const tasks = parent.locator("[data-tasks]");
  await expect(button(tasks, "Acknowledge")).toHaveCount(2);
  await button(tasks, "Acknowledge").first().click();
  await expect(button(tasks, "Acknowledge")).toHaveCount(1, { timeout: 20000 });
  const receipts = await center(owner, "Class receipts");
  await expect(receipts).toContainText("Confirmed 1/1", { timeout: 20000 });
  await receipts
    .getByRole("button", { name: /Remind unconfirmed on page/ })
    .click();
  await expect(receipts).toContainText(/Processed [1-9]/, { timeout: 20000 });
  sql(`begin;do $slot$
 begin
 perform set_config('request.jwt.claim.sub',(select id::text from auth.users where email='${email("owner")}'),true);
 perform offer_campus('${north}','${a}',jsonb_build_object('start',to_char(now()+interval '25 days','YYYY-MM-DD')||'T12:00','minutes',60));
 end $slot$;commit;`);
  const original = sql(
    "select h.replacement from campus_closures h join occurrences o on o.id=h.original where o.session_id='" +
      a +
      "' and o.status='cancelled' order by o.starts_at limit 1",
  );
  const choice = await show(parent);
  const firstMakeup = choice.locator('[data-booked="' + original + '"]');
  const suggestion = firstMakeup.locator("[data-suggestion]");
  await expect(suggestion).toHaveCount(1, { timeout: 20000 });
  const makeup = await suggestion.getAttribute("data-suggestion");
  assert.notEqual(makeup, slot);
  await suggestion.click();
  await expect(firstMakeup).toHaveCount(0, { timeout: 20000 });
  await choice.locator('[data-booked="' + makeup + '"]').waitFor();
  await expect(choice).toContainText("Reserved 2");
  console.log(
    "PASS review center, independent receipt, capacity filter and makeup selection",
  );
  step = "makeup attendance";
  sql(
    "update occurrences set starts_at=now()-interval '3 days',ends_at=now()-interval '3 days'+interval '60 minutes' where id='" +
      makeup +
      "'",
  );
  const lessonMonth = sql(
    "select to_char(starts_at at time zone timezone,'YYYY-MM') from occurrences where id='" +
      makeup +
      "'",
  );
  await owner.goto(path + "&slot=" + makeup + "&month=" + lessonMonth);
  await button(student(owner), "Present").click();
  await expect(student(owner)).toContainText("Remaining 5", { timeout: 20000 });
  const statement = await show(parent);
  await expect(statement).toContainText("Ledger matches balance", {
    timeout: 20000,
  });
  await expect(statement).toContainText("Imported balance 5");
  await expect(statement).toContainText("Reserved 1");
  console.log(
    "PASS conflict rollback, two makeups, parent notices, attendance and ledger",
  );
  step = "visiting application";
  const teacher = await signup("teacher"),
    siteLead = await signup("lead"),
    cover = await signup("cover");
  for (const role of ["teacher", "lead", "cover"]) {
    sql(`begin; do $staff$ declare boss uuid; worker uuid; invite uuid; begin
 select id into boss from auth.users where email='${email("owner")}';
 select id into worker from auth.users where email='${email(role)}';
 perform set_config('request.jwt.claim.sub',boss::text,true);
 insert into provider_invitations(provider_id,email,token,status,invited_by_profile_id,teacher_location_id) values('${org}','${email(role)}',gen_random_uuid()::text,'pending',boss,'${south}') returning id into invite;
 perform set_config('request.jwt.claim.sub',worker::text,true);
 perform accept_provider_invitation((select token from provider_invitations where id=invite));
 perform set_config('request.jwt.claim.sub',boss::text,true);
 if '${role}'='teacher' then insert into class_leads values('${c}','${south}',invite);
 elsif '${role}'='lead' then perform campus_change('${south}','${c}','grant',jsonb_build_object('id',invite));end if;
 end $staff$;commit;`);
  }
  sql(`begin;do $visit$
 begin
 perform set_config('request.jwt.claim.sub',(select id::text from auth.users where email='${email("owner")}'),true);
 perform campus_change('${south}','${c}','import',jsonb_build_array(jsonb_build_object('code','S${code}','label','Visitor host','credits',4),jsonb_build_object('code','B${code}','label','Regular','credits',3)));
 perform offer_campus('${south}','${c}',jsonb_build_object('start',to_char(now()+interval '23 days','YYYY-MM-DD')||'T12:00','minutes',60));
 perform offer_campus('${south}','${c}',jsonb_build_object('start',to_char(now()+interval '24 days','YYYY-MM-DD')||'T12:00','minutes',90));
 insert into campus_entries(student,slot,charge_absent) select s.id,o.id,false from campus_students s join occurrences o on o.session_id=s.class_id where s.org='${org}' and s.code='B${code}' and o.ends_at-o.starts_at=interval '60 minutes';
 end $visit$;commit;`);
  let visit = sql(
    "select id from occurrences where session_id='" +
      c +
      "' order by starts_at limit 1",
  );
  for (const p of [parent, other]) {
    const panel = await show(p);
    const ask = panel.getByRole("button", { name: /Request exchange/ });
    await ask.first().waitFor();
    await expect(
      panel.getByRole("button", { name: /Request exchange.*90 min/ }),
    ).toHaveCount(0);
    await ask.first().click();
    await button(panel, "Withdraw exchange").waitFor();
    if (p === parent) {
      await button(panel, "Withdraw exchange").click();
      await ask.first().waitFor();
      await ask.first().click();
      await button(panel, "Withdraw exchange").waitFor();
    }
  }
  if (process.env.EXCHANGE_RACE === "1") {
    await import("./test-exchange-race.mjs");
    await browser.close();
    process.exit(0);
  }
  step = "visiting approval";
  const review = await center(owner, "Visiting makeups");
  const selections = review.getByRole("checkbox");
  await expect(selections).toHaveCount(2, { timeout: 20000 });
  await selections.first().check();
  await selections.last().check();
  await review.getByRole("button", { name: /Approve selected/ }).click();
  await expect(review).toContainText("Processed 2", { timeout: 20000 });
  step = "last visiting seat";
  const panels = await Promise.all([show(parent), show(other)]);
  const confirm = panels.map((p) => button(p, "Confirm visiting seat"));
  await Promise.all(confirm.map((b) => b.waitFor()));
  await Promise.all(confirm.map((b) => b.click()));
  await Promise.all(
    panels.map((p) =>
      expect(p).toContainText(/Saved|Availability or approval changed/, {
        timeout: 25000,
      }),
    ),
  );
  const winner = sql(
    "select s.code from campus_entries e join campus_students s on s.id=e.student where s.code not like 'B%' and slot='" +
      visit +
      "'",
  );
  assert.ok([code, "Q" + code].includes(winner));
  assert.equal(
    sql(
      "select count(*) from makeup_requests q join campus_entries e on e.slot=q.source and e.student=q.student where q.target='" +
        visit +
        "' and q.state='approved'",
    ),
    "1",
  );
  step = "second closure";
  const originalVisit = visit;
  await owner.goto("/provider/campus?site=" + south + "&group=" + c);
  const again = owner.locator("[data-closures]");
  await again.locator("summary").click();
  await again.locator("input[type=checkbox]").first().check();
  await field(again, "reason").fill("Second closure");
  await field(again, "days").fill("5");
  await button(again, "Schedule replacements").click();
  await expect(again).toContainText("Replaced lessons 1", { timeout: 20000 });
  visit = sql(
    "select replacement from campus_closures where original='" +
      originalVisit +
      "'",
  );
  assert.ok(visit);
  assert.equal(
    sql(
      "select count(*) from makeup_requests where target='" +
        visit +
        "' and state='booked'",
    ),
    "1",
  );
  step = "assign substitute then third closure";
  sql(`begin;do $sub$ declare actor uuid; tok text; inv uuid;begin
 select id into actor from auth.users where email='${email("owner")}';
 perform set_config('request.jwt.claim.sub',actor::text,true);
 select id into strict inv from provider_invitations where provider_id='${org}' and email='${email("cover")}';
 select extract(epoch from o.updated_at)::text||':'||t.revision::text into tok from occurrences o join lesson_teaching t on t.occurrence_id=o.id where o.id='${visit}';
 perform manage_lesson('${visit}','assign',tok,inv);
 end $sub$;commit;`);
  const prior = visit;
  await owner.reload();
  await again.locator("summary").click();
  await again.locator('input[name="' + visit + '"]').check();
  await field(again, "reason").fill("Third closure");
  await field(again, "days").fill("3");
  await button(again, "Schedule replacements").click();
  await expect(again).toContainText("Replaced lessons 1", { timeout: 20000 });
  visit = sql(
    "select replacement from campus_closures where original='" + prior + "'",
  );
  assert.ok(visit);
  assert.equal(
    sql(
      "select count(*) from lesson_teaching t join auth.users u on u.id=t.teacher_id where t.occurrence_id='" +
        visit +
        "' and u.email='" +
        email("cover") +
        "' and override_lead",
    ),
    "1",
  );
  const familyPanel = await show(winner === code ? parent : other);
  await familyPanel.locator('[data-booked="' + visit + '"]').waitFor();
  await expect(
    familyPanel.locator('[data-booked="' + originalVisit + '"]'),
  ).toHaveCount(0);
  step = "visiting attendance";
  sql(
    "update occurrences set starts_at=date_trunc('day',now(),'America/Toronto'),ends_at=date_trunc('day',now(),'America/Toronto')+interval '1 hour' where id='" +
      visit +
      "'",
  );
  async function roll(p, url) {
    await p.goto(url);
    const board = p.locator("[data-visitors]");
    await board.locator("summary").click();
    await button(board, "Mark visiting student present").waitFor();
    return board;
  }
  await teacher.goto("/provider/teaching");
  const old = teacher.locator("[data-register]");
  await old.locator("summary").click();
  await button(old, "Refresh").waitFor();
  await expect(old.locator('[data-lesson="' + visit + '"]')).toHaveCount(0);
  await cover.setViewportSize({ width: 375, height: 812 });
  await cover.goto("/provider/teaching");
  const register = cover.locator("[data-register]");
  await register.locator("summary").click();
  await button(register, "Today").click();
  await register.locator('[data-lesson="' + visit + '"]').click();
  await button(register, "Select unmarked").click();
  const leadBoard = await roll(
    siteLead,
    "/provider/campus?site=" + south + "&group=" + c,
  );
  step = "batch attendance";
  await button(register, "Late (2)").click();
  await expect(register).toContainText("Saved 2", { timeout: 20000 });
  step = "incorrect attendance recovery";
  await register.locator("input[name=q]").fill(winner);
  await button(register, "Search").click();
  await button(register, "Reset").waitFor();
  await expect(register.locator("article")).toHaveCount(1);
  const learner = register.locator("article").filter({ hasText: winner });
  await learner.locator("[data-fix] summary").click();
  await learner.locator("select").selectOption("unmarked");
  await learner
    .locator("input[name=reason]")
    .fill("Wrong check-in, verify roster");
  await button(learner, "Request correction").click();
  await expect(learner).toContainText("Pending", { timeout: 20000 });
  await owner.goto("/provider/teaching");
  const dashboard = owner.locator("[data-register]");
  await dashboard.locator("summary").click();
  await button(dashboard, "Corrections").click();
  await dashboard.locator('[data-lesson="' + visit + '"]').click();
  await button(dashboard, "Approve correction").click();
  await expect(dashboard).toContainText("Credit change 1", { timeout: 20000 });
  assert.equal(
    sql("select credits from campus_students where code='" + winner + "'"),
    winner === code ? "5" : "4",
  );
  await button(register, "Refresh").click();
  await expect(learner).toContainText("Unmarked");
  await learner.locator("input[type=checkbox]").check();
  await button(register, "Present (1)").click();
  await expect(learner).toContainText("Present");
  assert.ok(
    await cover.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "PASS today, mobile search, undo, restore one credit and recheck",
  );
  step = "teacher feedback";
  await register
    .locator("textarea")
    .fill("Practice the opening exercise slowly.");
  await button(register, "Send feedback").click();
  await expect(register).toContainText("Saved 1", { timeout: 20000 });
  const guardian = winner === code ? parent : other;
  await guardian.goto("/account/family");
  const progress = guardian.locator("#progress");
  await progress.locator("summary").click();
  await expect(progress).toContainText("Practice the opening exercise slowly.");
  await button(progress, "Acknowledge feedback").click();
  await expect(progress).toContainText("Feedback acknowledged");
  const familyChat = progress.locator("[data-thread]").first();
  await familyChat.locator("summary").click();
  await familyChat.locator("textarea").fill("Can we practise in two parts?");
  await button(familyChat, "Send reply").click();
  await expect(familyChat).toContainText("two parts");
  await button(register, "Refresh").click();
  await expect(register).toContainText("Acknowledgements 1");
  const chat = register.locator("[data-thread]").first();
  await chat.locator("summary").click();
  await expect(chat).toContainText("two parts");
  await chat.locator("textarea").fill("Yes, start with the opening.");
  await button(chat, "Send reply").click();
  await expect(chat).toContainText("Yes, start");
  await button(familyChat, "Refresh replies").click();
  await expect(familyChat).toContainText("Yes, start");
  const growth = guardian.locator("[data-growth]");
  await growth.locator("summary").click();
  await expect(growth).toContainText("Practice the opening");
  console.log("PASS two-way feedback and learning progress");
  console.log(
    "PASS multiple closures, substitute, mixed batch of 2, feedback, parent confirmation",
  );
  await button(leadBoard, "Mark visiting student present").click();
  await expect(leadBoard).toContainText("Not saved", { timeout: 20000 });
  console.log(
    "PASS withdrawal, reapply, closure rebind, teacher attendance and stale campus lead replay",
  );
  const after = await show(winner === code ? parent : other);
  await expect(after).toContainText("Ledger matches balance", {
    timeout: 20000,
  });
  await expect(after).toContainText(
    "Imported balance " + (winner === code ? 4 : 3),
  );
  assert.equal(
    sql(
      "select count(*) from campus_log where slot='" + visit + "' and delta=-1",
    ),
    "3",
  );
  console.log(
    "PASS reminders, equal duration, batch approval, concurrent last seat, original retained, check-in, balance",
  );
  step = "cursor pagination";
  sql(
    `insert into notifications(profile_id,type,title_en,title_zh,body_en,body_zh,href) select id,'system','Page test','Page test','Record '||i,'Record '||i,'/account/notifications' from auth.users cross join generate_series(1,42) i where email='${email("parent")}'`,
  );
  await parent.goto("/account/notifications?filter=unread");
  const notes = parent.locator("li").filter({ hasText: "Page test" });
  await expect(notes).toHaveCount(20);
  const seen = await notes.allTextContents();
  await parent.getByRole("link", { name: "Older notifications" }).click();
  await parent.waitForURL(/cursor=/);
  await expect(notes).toHaveCount(20);
  assert.ok((await notes.allTextContents()).every((x) => !seen.includes(x)));
  console.log("PASS equal timestamps, unread seek no duplicates");
  step = "alternate name consent";
  await parent.goto("/account/family");
  sql(
    "update campus_students set label='Alternate Learner' where code='" +
      duplicate +
      "'",
  );
  await field(parent, "kid").selectOption({ index: 1 });
  await field(parent, "guardian").fill(email("other"));
  await button(parent, "Invite guardian").click();
  await expect(parent.locator("#guardians")).toContainText("Pending", {
    timeout: 20000,
  });
  await other.goto("/account/family");
  await button(other, "Accept invite").click();
  await button(other, "End sharing").waitFor();
  const identity = await open(owner);
  const verify = identity.locator("[data-verify]");
  await verify.locator("summary").click();
  await field(verify, "secondary").fill(duplicate);
  await field(verify, "originalName").fill("Alternate Learner");
  await field(verify, "note").fill("Family verified both records");
  await button(verify, "Request identity check").click();
  await expect(identity).toContainText("Saved", { timeout: 20000 });
  for (const [index, p] of [parent, other].entries()) {
    await p.goto("/account/notifications");
    const inbox = p.locator("[data-tasks]");
    if (!index) {
      await field(inbox, "code").fill("WRONG");
      await button(inbox, "Authorize merge").click();
      await expect(inbox).toContainText("Check the ID", { timeout: 20000 });
    }
    await field(inbox, "code").fill(duplicate);
    await button(inbox, "Authorize merge").click();
    await expect(inbox).toContainText("Authorized, awaiting completion", {
      timeout: 20000,
    });
    const queue = await center(owner, "Identity approvals");
    await expect(queue).toContainText("Confirmed " + (index + 1) + "/2", {
      timeout: 20000,
    });
    if (!index) await expect(button(queue, "Complete merge")).toHaveCount(0);
    else {
      await button(queue, "Complete merge").click();
      await expect(queue).toContainText("combined", { timeout: 20000 });
    }
  }
  await parent.goto("/account/family");
  await expect(parent.locator("#claims article")).toHaveCount(2);
  const combined = await open(owner);
  await combined.getByRole("button", { name: /Undo merge/ }).click();
  await expect(combined).toContainText("Saved", { timeout: 20000 });
  await parent.reload();
  await expect(parent.locator("#claims article")).toHaveCount(1);
  console.log(
    "PASS wrong ID blocked, both consents required, alternate-name merge and undo",
  );
} catch (e) {
  console.error(
    step,
    e.name,
    e.message
      .split("\n")[0]
      .replace(/[0-9a-z-]{15,}/gi, "...")
      .slice(0, 120),
    e.stack
      .split("\n")
      .filter((x) => x.includes("test-controls-journey.mjs:"))
      .slice(-2),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
