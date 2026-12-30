import { expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
export async function campusJourney({
  claimant,
  substitute,
  sql,
  stage,
  button,
  field,
  check,
}) {
  const campus = sql("select id from locations where name='North Campus'");
  const south = sql("select id from locations where name='South Campus'");
  const group = sql("select id from sessions where slug='piano-pack'");
  const path = "/provider/campus?site=" + campus + "&group=" + group;
  stage("campus delegation", claimant);
  await claimant.goto(path);
  await claimant.getByText("Campus managers", { exact: true }).click();
  await button(claimant, "Grant manager").click();
  await button(claimant, "Revoke manager").waitFor();
  await substitute.goto("/provider/campus?site=" + south);
  await expect(substitute.getByText(/No access to this campus/)).toBeVisible();
  await substitute.goto(path);
  const p = substitute;
  p.on("dialog", (d) => d.accept());
  stage("campus upload and pagination", p);
  const roster = Array.from(
    { length: 501 },
    (_, i) => "ST" + String(i + 1).padStart(5, "0") + ",Learner " + i + ",4",
  ).join("\r\n");
  await p.getByText("Import students", { exact: true }).click();
  await p.locator("input[type=file]").setInputFiles({
    name: "students.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("code,name,credits\r\n" + roster),
  });
  await button(p, "Confirm import").click();
  await check("select count(*) from campus_students", "501");
  await p.locator('[data-code="ST00001"]').waitFor();
  await expect(p.locator("[data-code]")).toHaveCount(25);
  await button(p, "Next").click();
  await p.locator('[data-code="ST00026"]').waitFor();
  const exported = async (page, label) => {
    const pending = page.waitForEvent("download");
    await button(page, label).click();
    const file = await pending;
    const contents = await readFile(await file.path(), "utf8");
    await file.delete();
    return contents;
  };
  const all = await exported(p, "Export filtered roster");
  expect(all.split("\r\n")).toHaveLength(502);
  expect(all).toContain("ST00501");
  await field(p, "search").fill("ST00001");
  await button(p, "Search").click();
  await p.locator('[data-code="ST00001"]').waitFor();
  await expect(p.locator("[data-code]")).toHaveCount(1);
  stage("schedule imported students", p);
  await p.getByText("Schedule imported class", { exact: true }).click();
  await field(p, "start").fill(
    sql(
      "select to_char((now() at time zone 'America/Toronto')+interval '14 days','YYYY-MM-DD\"T\"13:00')",
    ),
  );
  await button(p, "Schedule class").click();
  await check("select count(*) from campus_entries", "501");
  const lesson = sql("select slot from campus_entries limit 1");
  await check(
    "select reserved_count from occurrence_inventory where occurrence_id='" +
      lesson +
      "'",
    "501",
  );
  sql(
    "update occurrences set starts_at=now()-interval '30 minutes',ends_at=now()+interval '30 minutes' where id='" +
      lesson +
      "'",
  );
  stage("sign-in and renewal", p);
  await p.goto(path + "&slot=" + lesson + "&search=ST00001");
  const student = p.locator('[data-code="ST00001"]');
  await button(student, "Present").click();
  await expect(student).toContainText("Remaining 3", { timeout: 15000 });
  await student
    .getByText("Manual renewal (no charge)", { exact: true })
    .click();
  await field(student, "units").fill("2");
  await button(student, "Confirm renewal").click();
  await expect(student).toContainText("Remaining 5", { timeout: 15000 });
  const report = await exported(p, "Export class report");
  expect(report).toContain('"501","1","1","2"');
  await claimant.goto(
    "/provider?provider=" +
      sql("select provider_id from locations where id='" + campus + "'"),
  );
  expect(await exported(claimant, "Export operations")).toContain(
    "Credits used",
  );
  stage("revoke campus manager", claimant);
  await claimant.goto(path);
  await claimant.getByText("Campus managers", { exact: true }).click();
  await button(claimant, "Revoke manager").click();
  await button(claimant, "Grant manager").waitFor();
  await p.reload();
  await p.getByText(/No access to this campus/).waitFor();
  stage("owner cross-campus class allocation", claimant);
  const southId = sql("select id from locations where name='South Campus'");
  const northId = sql("select id from locations where name='North Campus'");
  const source = sql("select id from sessions where slug='piano-pack'");
  const destination = sql("select id from sessions where slug='piano-trial'");
  sql(
    "insert into session_locations(session_id,location_id) values('" +
      destination +
      "','" +
      southId +
      "') on conflict do nothing",
  );
  await claimant.setViewportSize({ width: 375, height: 830 });
  await claimant.goto(
    "/provider/campus?site=" + northId + "&group=" + source + "&search=MOVE",
  );
  await claimant.getByText("Import students", { exact: true }).click();
  await claimant.locator("input[type=file]").setInputFiles({
    name: "transfer.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("code,name,credits\nMOVE01,First,5\nMOVE02,Second,6"),
  });
  await button(claimant, "Confirm import").click();
  await claimant.locator('[data-code="MOVE02"]').waitFor();
  await button(claimant, "Select page").click();
  await field(claimant, "destination").selectOption(
    southId + "/" + destination,
  );
  await button(claimant, "Assign selected (2)").click();
  await check(
    "select count(*) from campus_students where campus='" +
      southId +
      "' and class_id='" +
      destination +
      "' and code like 'MOVE%'",
    "2",
  );
  await claimant.goto(
    "/provider/campus?site=" + southId + "&group=" + destination,
  );
  await expect(claimant.locator('[data-code="MOVE01"]')).toContainText(
    "Remaining 5",
  );
  await expect(claimant.locator('[data-code="MOVE02"]')).toContainText(
    "Remaining 6",
  );
  expect(
    await claimant.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await claimant.goto(
    "/provider?provider=" +
      sql("select provider_id from locations where id='" + northId + "'"),
  );
  const ops = claimant.locator("#operations");
  await expect(
    ops.locator("dl div").filter({ hasText: "Imported usage" }).locator("dd"),
  ).toHaveText("1");
  await expect(
    ops
      .locator("dl div")
      .filter({ hasText: "Imported renewals" })
      .locator("dd"),
  ).toHaveText("2");
  const download = claimant.waitForEvent("download");
  await button(ops, "Export operations").click();
  const file = await download;
  const csv = await (
    await import("node:fs/promises")
  ).readFile(await file.path(), "utf8");
  await file.delete();
  expect(csv).toContain('"Imported usage","1"');
  expect(csv).toContain('"Imported renewals","2"');
  await claimant.setViewportSize({ width: 1100, height: 860 });
  console.log("PASS assignment, mobile and imported attendance reporting");
}
