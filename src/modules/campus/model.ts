import { z } from "zod";
const s = z.string(),
  n = z.number(),
  b = z.boolean(),
  id = z.uuid();
export const directory = z.array(
  z.object({
    id,
    org: id,
    name: s,
    provider: s,
    owner: b,
    team: z.array(z.object({ id, name: s, lead: b })),
    classes: z.array(z.object({ id, en: s, zh: s })),
  }),
);
export const roster = z.object({
  total: n,
  month: s,
  slots: z.array(z.object({ id, time: s, started: b })),
  rows: z.array(
    z.object({
      id,
      name: s,
      code: s,
      balance: n.nullable(),
      claim: s.optional(),
      claimVersion: id.optional(),
      revision: id.nullable(),
      held: n,
      mark: s.nullable(),
      version: id.nullable(),
    }),
  ),
  used: n,
  attendance: n,
  renewed: n,
  enrolled: n,
  onlineVisits: n,
});
export const filter = z.object({
  p_location: id,
  p_class: id,
  p_slot: z.union([id, z.literal("")]),
  p_month: s.regex(/^(?:[1-9]\d{3}-(?:0[1-9]|1[012]))?$/),
  p_query: s.max(100),
  p_online: b,
});
export type Filter = z.infer<typeof filter>;
export type Result = z.infer<typeof roster>;
export type Campus = z.infer<typeof directory>[number];
export const student = z.object({
  code: s.regex(/^[A-Za-z0-9_-]{1,48}$/),
  label: s
    .trim()
    .min(1)
    .max(100)
    .refine((v) => !/[\p{Cc}]/u.test(v)),
  credits: n.int().min(0).max(100000),
});
export type ImportRow = z.infer<typeof student>;
export function parse(text: string): ImportRow[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split(/\r?\n/);
  if (
    !["code,name,credits", "学号,姓名,剩余课时"].includes(
      lines.shift()?.replaceAll('"', "").trim() ?? "",
    ) ||
    !lines.length ||
    lines.length > 3000
  )
    throw Error("0");
  const seen = new Set<string>();
  return lines.map((line, index) => {
    const row: string[] = [];
    let cell = "",
      quoted = false,
      end = false;
    const fail = () => {
      throw Error(String(index + 2));
    };
    for (const ch of line) {
      if (ch === '"') {
        if (quoted) {
          quoted = false;
          end = true;
        } else if (end) {
          cell += '"';
          quoted = true;
          end = false;
        } else if (!cell) quoted = true;
        else fail();
      } else if (ch === "," && !quoted) {
        row.push(cell.trim());
        cell = "";
        end = false;
      } else if (end) fail();
      else cell += ch;
    }
    row.push(cell.trim());
    const [code, label, units] = row;
    if (
      quoted ||
      row.length !== 3 ||
      !/^\d+$/.test(units) ||
      seen.has(code.toLowerCase())
    )
      fail();
    const result = student.safeParse({ code, label, credits: Number(units) });
    if (!result.success) throw Error(String(index + 2));
    seen.add(code.toLowerCase());
    return result.data;
  });
}
export function csv(rows: (string | number)[][]) {
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((v) => {
            const value = String(v);
            return (
              '"' +
              (/^[\s\uFEFF]*[=+@-]/.test(value) ? "'" : "") +
              value.replaceAll('"', '""') +
              '"'
            );
          })
          .join(","),
      )
      .join("\r\n")
  );
}
export function download(file: string, rows: (string | number)[][]) {
  const url = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = file + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
