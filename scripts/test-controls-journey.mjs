import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import {
  fixture,
  sql,
  field,
  button,
  browser,
  email,
} from "./campus-fixture.mjs";
let step = "fixture";
try {
  const { owner, parent, other, north, a, b, org, code } = await fixture();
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
    "update occurrences set starts_at=now()-interval '15 minutes',ends_at=now()+interval '45 minutes' where id='" +
      makeup +
      "'",
  );
  await owner.goto(path + "&slot=" + makeup);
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
  step = "alternate name consent";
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
    e.stack
      .split("\n")
      .filter((x) => x.includes("test-controls-journey.mjs:"))
      .slice(-2),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
