import { z } from "zod";
const s = z.string(),
  n = z.number(),
  b = z.boolean(),
  optional = s.nullable();
export const mark = z.enum(["unmarked", "present", "late", "absent"]);
export const report = z.object({
  importedUsed: n,
  importedVisits: n,
  importedRenewed: n,
  pipeline: z.array(n).length(5),
  agenda: z.array(
    z.object({
      id: s,
      en: s,
      zh: optional,
      place: optional,
      time: s,
      pending: b,
      missing: b,
      rollcall: b,
    }),
  ),
  today: s,
  month: s,
  owner: b,
  campuses: z.array(z.object({ id: s, name: s })),
  tasks: z.object({
    open: n,
    due: n,
    mine: n,
    teacherLeave: n,
    leave: n,
    lessons: n,
    attendance: n,
    teachers: n,
  }),
  inquiries: n,
  renewed: n,
  booked: n,
  attended: n,
  converted: n,
  staff: z.array(
    z.object({ id: optional, name: optional, actions: n, converted: n }),
  ),
  classes: z.array(
    z.object({
      id: s,
      en: s,
      zh: optional,
      place: optional,
      teacher: optional,
      name: optional,
      time: s,
      minutes: n,
      started: b,
      pending: b,
      mark,
      token: s,
      missing: n,
      present: n,
      used: n,
    }),
  ),
});
export type Report = z.infer<typeof report>;
export function rate(a: number, b: number) {
  return b ? Math.round((100 * a) / b) + "%" : "—";
}
export function totals(rows: Report["classes"]) {
  const team = new Map<
    string,
    {
      name: string | null;
      count: number;
      minutes: number;
      attended: number;
      late: number;
      absent: number;
      missing: number;
      credited: number;
    }
  >();
  let used = 0,
    present = 0;
  for (const c of rows) {
    used += c.used;
    present += c.present;
    if (!c.teacher) continue;
    const t = team.get(c.teacher) ?? {
      name: c.name,
      count: 0,
      minutes: 0,
      attended: 0,
      late: 0,
      absent: 0,
      missing: 0,
      credited: 0,
    };
    t.count++;
    t.minutes += c.minutes;
    if (c.started) {
      if (c.mark === "unmarked") t.missing++;
      if (c.mark === "absent") t.absent++;
      if (c.mark === "present" || c.mark === "late") {
        t.attended++;
        t.credited += c.minutes;
      }
      if (c.mark === "late") t.late++;
    }
    team.set(c.teacher, t);
  }
  return { used, present, team };
}
