import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { browser, signup, sql, button, email } from "./campus-fixture.mjs";

// campus-fixture refuses non-isolated databases. No hosted writes.
try {
  sql(`begin;
    insert into activity_categories(code,slug,name_en,name_zh)
      values('stem','stem','STEM & Robotics','科技与机器人') on conflict(slug) do nothing;
    do $$
    declare org uuid; loc uuid; course uuid; item record;
    begin
      if exists(select from providers where slug like 'qa-vnext-%') then return; end if;
      insert into providers(slug,name,status) values('qa-vnext-'||gen_random_uuid(),'QA Academy','active') returning id into org;
      for item in select * from (values ('stem','Markham','published','target'),('arts','Markham','published','arts'),('stem','Toronto','published','away'),('stem','Markham','draft','hidden')) as f(cat,city,state,label) loop
        insert into locations(provider_id,name,city) values(org,item.label,item.city) returning id into loc;
        insert into programs(provider_id,activity_category_id,slug,title_en,title_zh,status)
          select org,id,item.label,'QA LEGO '||item.label,'机器人 '||item.label,item.state::program_status from activity_categories where slug=item.cat returning id into strict course;
        insert into program_locations(program_id,location_id) values(course,loc);
      end loop;
    end $$;commit;`);
  const p = await signup("owner");
  const year = Number(
    new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      timeZone: "America/Toronto",
    }).format(new Date()),
  );
  await p.locator("#child-name").fill("QA");
  // Use ordinary GoTrue signups and their own JWTs through the isolated gateway.
  async function register() {
    const client = createClient(
      "http://127.0.0.1:55421",
      "sb_publishable_disposable_isolated_test",
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data, error } = await client.auth.signUp({
      email: randomUUID() + "@example.org",
      password: randomUUID(),
    });
    expect(error).toBeNull();
    expect(data.session !== null).toBe(true);
    return { client, profile_id: data.user.id };
  }
  const a = await register(),
    b = await register();
  const children = (actor) => actor.client.from("family_children");
  const row = {
    profile_id: a.profile_id,
    display_name: "QA REST",
    birth_year: year,
  };
  expect(
    (await children(a).insert({ ...row, birth_year: year + 1 })).error?.code,
  ).toBe("23514");
  const saved = await children(a).insert(row).select("id").single();
  expect(saved.error).toBeNull();
  const id = saved.data.id;
  expect(
    (
      await children(a)
        .update({ birth_year: year + 1 })
        .eq("id", id)
    ).error?.code,
  ).toBe("23514");
  expect((await children(b).select("id").eq("id", id)).data).toEqual([]);
  expect(
    (await children(b).update({ birth_year: 2018 }).eq("id", id).select("id"))
      .data,
  ).toEqual([]);
  expect((await children(b).insert(row)).error?.code).toBe("42501");
  expect(
    (await children(a).select("birth_year").eq("id", id).single()).data,
  ).toEqual({ birth_year: year });
  console.log(
    "Authenticated REST insert, update, ownership and readback passed",
  );
  const input = p.locator("[name=birth_year]").first();
  await input.fill(String(year + 1));
  expect(await input.evaluate((el) => el.validity.rangeOverflow)).toBe(true);
  await input.fill(String(year));
  await button(p, "Save Child Profile").click();
  await button(p, "Edit").click();
  await input.fill("2018");
  await button(p, "Save").click();
  await p.getByText("Born 2018").waitFor();
  await p.reload();
  await p.getByText("Born 2018").waitFor();
  await signup("other");
  const actor = sql(
    "select id from auth.users where email='" + email("owner") + "'",
  );
  const other = sql(
    "select id from auth.users where email='" + email("other") + "'",
  );
  sql(`begin;
    set local role authenticated;
    set local request.jwt.claim.sub='${actor}';
    do $$ begin
      if (select count(*) from family_children)<>1 or exists(select from family_children where profile_id='${other}') then raise exception 'family visibility'; end if;
      update family_children set birth_year=2017 where profile_id='${other}';
      if found then raise exception 'foreign edit'; end if;
      begin
        update family_children set birth_year=${year + 1} where profile_id='${actor}';
        raise exception 'future update allowed';
      exception when check_violation then null; end;
      begin
        insert into family_children(profile_id,display_name,birth_year) values('${actor}','QA',${year + 1});
        raise exception 'future insert allowed';
      exception when check_violation then null; end;
    end $$;rollback;`);
  console.log(
    "Family create, edit, reload, future year and cross-family guards passed",
  );
  for (const [locale, label] of [
    ["en", "STEM & Robotics"],
    ["fr", "STIM et robotique"],
    ["zh", "科技与机器人"],
  ]) {
    await p
      .context()
      .addCookies([
        { name: "elumi_locale", value: locale, url: "http://127.0.0.1:3100" },
      ]);
    await p.goto("/discover?category=stem&locality=Markham&q=target");
    await expect(p.locator("#discover-category option[value=stem]")).toHaveText(
      label,
    );
    await p.goto("/discover?category=stem&locality=Markham");
    const titles = p.locator(
      "section[aria-labelledby=discover-programs-title] h3",
    );
    await expect(titles).toHaveCount(1);
    await expect(titles).toContainText("target");
    await p.goto("/categories/stem");
    await expect(
      p.getByRole("heading", { name: label, exact: true }),
    ).toBeVisible();
    await expect(p.getByText(/(LEGO|机器人) target/)).toBeVisible();
  }
  console.log(
    "Markham, STEM, multilingual category pages and exclusions passed",
  );
} finally {
  await browser.close();
}
