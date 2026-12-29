import { z } from "zod";

export const lessonSchema = z.object({
  id: z.string().uuid(),
  session: z.string().uuid(),
  organization: z.string(),
  campus: z.string().nullable(),
  course: z.string(),
  courseZh: z.string().nullable(),
  title: z.string(),
  titleZh: z.string().nullable(),
  timezone: z.string(),
  start: z.string(),
  end: z.string(),
  expected: z.string(),
  state: z.enum(["scheduled", "cancelled", "completed"]),
  editable: z.boolean(),
  checkable: z.boolean(),
  pending: z.boolean(),
  override: z.boolean(),
  teacher: z.string().nullable(),
  teacherInvite: z.string().nullable(),
  lead: z.string().nullable(),
  choices: z.array(z.object({ id: z.string(), name: z.string() })),
  roster: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      quantity: z.number(),
      mark: z.enum(["present", "late", "absent", "unmarked"]),
    }),
  ),
});
export type Lesson = z.infer<typeof lessonSchema>;
const local = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
const base = z
  .object({ id: z.string().uuid(), expected: z.string().min(1).max(100) })
  .strict();
export const operation = z.union([
  base.extend({
    action: z.enum(["lead", "assign"]),
    target: z.string().uuid(),
  }),
  base.extend({ action: z.enum(["leave", "withdraw", "clear", "decline"]) }),
  base.extend({
    action: z.enum(["present", "late", "absent", "unmarked"]),
    target: z.string().uuid(),
    previous: z.enum(["present", "late", "absent", "unmarked"]),
  }),
  base
    .extend({ action: z.literal("move"), start: local, end: local })
    .refine((x) => x.start < x.end),
]);
export function lessonError(code: string) {
  if (code === "P0022") return "credits";
  if (code === "23P01") return "overlap";
  if (code === "40001" || code === "40P01") return "stale";
  if (code === "42501") return "denied";
  return "invalid";
}
