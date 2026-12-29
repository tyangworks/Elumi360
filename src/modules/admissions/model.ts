import { z } from "zod";
const s = z.string(),
  n = z.number(),
  b = z.boolean(),
  title = { name: s, zh: s.nullable() };
const lesson = z.object({
  id: s,
  course: s,
  zh: s.nullable(),
  trial: b,
  mark: s.nullable(),
  status: s,
  time: s,
  booked: s,
  campus: s.nullable(),
  slot: s,
});
const pack = z.object({
  ...title,
  units: n,
  used: n,
  booked: n,
  frozen: b,
  expiry: s.nullable(),
  days: n.nullable(),
});
export const schema = z.object({
  owner: b,
  me: s,
  members: z.array(z.object({ id: s, role: s, name: s.nullable() })),
  accounts: z.record(
    s,
    z.object({ agent: s.nullable(), tags: z.array(s), revision: s }),
  ),
  records: z.record(
    s,
    z.object({
      state: s.nullable(),
      feedback: s.nullable(),
      pack: s.nullable(),
    }),
  ),
  renewals: z.array(z.object({ ...title, child: s, pack: s, at: s, added: n })),
  today: s,
  settings: z
    .object({ revision: s, low_units: n.nullable(), days_left: n.nullable() })
    .nullable(),
  slots: z.array(
    z.object({
      ...title,
      id: s,
      trial: b,
      time: s,
      place: s.nullable(),
      remaining: n,
      session: s,
      sessionZh: s.nullable(),
    }),
  ),
  families: z.array(
    z.object({
      id: s,
      inquiries: z.array(
        z.object({ id: s, subject: s, message: s, reply: s.nullable(), at: s }),
      ),
      events: z.array(
        z.object({
          id: s,
          note: s,
          due: s.nullable(),
          closed: b,
          slot: s.nullable(),
          at: s,
        }),
      ),
      students: z.array(
        z.object({
          id: s,
          name: s,
          lessons: z.array(lesson),
          packs: z.array(pack),
        }),
      ),
    }),
  ),
});
export type Data = z.infer<typeof schema>;
export type History = Pick<
  z.infer<typeof lesson>,
  "trial" | "mark" | "status" | "booked"
>[];
export function stage(rows: History) {
  const active = rows.filter((l) => l.status === "confirmed");
  const attended = active.filter(
    (l) => l.trial && (l.mark === "present" || l.mark === "late"),
  );
  const regular = active.filter((l) => !l.trial);
  if (
    regular.some((l) =>
      attended.some((t) => Date.parse(t.booked) < Date.parse(l.booked)),
    )
  )
    return "converted";
  if (regular.length) return "regular";
  if (active.some((l) => l.trial && (!l.mark || l.mark === "unmarked")))
    return "trial";
  if (attended.length) return "attended";
  if (rows.some((l) => l.status === "waitlisted")) return "waiting";
  if (active.some((l) => l.mark === "absent")) return "absent";
  return "inactive";
}
export function warning(p: z.infer<typeof pack>, rules: Data["settings"]) {
  if (p.frozen) return "frozen";
  if (p.days !== null && p.days < 0) return "expired";
  if (p.days !== null && rules?.days_left != null && p.days < rules.days_left)
    return "expiry";
  if (rules?.low_units != null && p.units - p.used <= rules.low_units)
    return "low";
  return null;
}

export function metrics(data: Pick<Data, "families" | "renewals">) {
  const children = data.families.flatMap((f) => f.students);
  const attended = (l: History[number]) =>
    l.status === "confirmed" && (l.mark === "late" || l.mark === "present");
  const tried = children.filter((c) =>
    c.lessons.some((l) => l.trial && attended(l)),
  ).length;
  const converted = children.filter(
    (c) => stage(c.lessons) === "converted",
  ).length;
  return {
    inquiries: data.families.reduce((n, f) => n + f.inquiries.length, 0),
    tried,
    converted,
    rate: tried ? Math.round((100 * converted) / tried) + "%" : "—",
    attendance: children
      .flatMap((c) => c.lessons)
      .filter((l) => !l.trial && attended(l)).length,
    renewals: data.renewals.length,
    units: data.renewals.reduce((n, r) => n + r.added, 0),
  };
}
