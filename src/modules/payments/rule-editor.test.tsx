import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { RuleEditor } from "./rule-editor";
import { parseRule } from "./rules";
const save = vi.hoisted(() => vi.fn());
vi.mock("./rule-actions", () => ({ saveCommissionRule: save }));
afterEach(() => {
  cleanup();
  save.mockReset();
});

it("submits the start and length of a shared calendar trial", async () => {
  save.mockResolvedValue("saved");
  render(
    <RuleEditor
      scope="global"
      values={{
        fee_bps: 1000,
        trial_start: null,
        trial_months: 0,
        revision: 1,
      }}
      zh
    />,
  );
  expect(screen.getByLabelText(/佣金比例/)).toHaveValue(10);
  const start = screen.getByLabelText(/开始日期/);
  expect(start).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/体验月数/), {
    target: { value: "3" },
  });
  fireEvent.change(start, { target: { value: "2027-01-01" } });
  fireEvent.click(screen.getByRole("button", { name: "保存全平台设置" }));
  expect(await screen.findByText("设置已保存。")).toBeVisible();
  expect(parseRule(save.mock.calls[0][0])).toEqual({
    p_provider: "global",
    p_bps: 1000,
    p_months: 3,
    p_start: "2027-01-01",
    p_revision: 1,
  });
});

it("can override only the rate and reports a stale revision", async () => {
  save.mockResolvedValue("conflict");
  render(
    <RuleEditor
      scope="64151681-5ecd-460c-8966-c9587e085501"
      values={{
        fee_bps: null,
        trial_start: null,
        trial_months: null,
        revision: 0,
      }}
      zh={false}
    />,
  );
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  fireEvent.change(screen.getByLabelText(/Commission rate/), {
    target: { value: "8.25" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Save provider settings" }),
  );
  expect(await screen.findByText(/Reload before saving/)).toBeVisible();
  expect(parseRule(save.mock.calls[0][0])).toMatchObject({
    p_bps: 825,
    p_months: -1,
    p_revision: 0,
  });
});
