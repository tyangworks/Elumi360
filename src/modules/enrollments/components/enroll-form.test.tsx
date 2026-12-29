import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { EnrollmentSteps } from "./enroll-form";
import { authLink } from "@/modules/auth/redirects";

const save = vi.hoisted(() => vi.fn());
vi.mock("../actions", () => ({ createEnrollmentAction: save }));
afterEach(() => {
  cleanup();
  save.mockReset();
});
function show(
  price = 0,
  remaining = 4,
  plan?: import("../../programs/offer").CoursePlan,
) {
  render(
    <EnrollmentSteps
      occurrenceId="one"
      plan={plan}
      locale="zh"
      childrenOptions={[{ id: "child", display_name: "测试学员" }]}
      quote={{
        provider_name: "Example",
        provider_slug: "example",
        program_en: "Art",
        program_zh: "绘画",
        session_en: "Studio",
        session_zh: "画室",
        starts_at: "2027-03-10T16:00:00Z",
        ends_at: "2027-03-10T17:00:00Z",
        place: "Room 2",
        timezone: "America/Toronto",
        remaining,
        unit_cents: price,
        currency: "CAD",
      }}
    />,
  );
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
it("preserves enrollment links across authentication and rejects external paths", () => {
  expect(authLink("/sign-up", "/enroll/one")).toBe(
    "/sign-up?next=%2Fenroll%2Fone",
  );
  expect(authLink("/sign-in", "//external.example")).toBe("/sign-in");
});
it("reviews and edits before submitting once", async () => {
  show();
  save.mockResolvedValue({
    ok: true,
    enrollmentId: "abc",
    status: "confirmed",
  });
  fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2" } });
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "child" },
  });
  fireEvent.change(screen.getByRole("textbox"), {
    target: { value: "请确认教室" },
  });
  click("下一步：核对订单");
  expect(screen.getByText(/测试学员/)).toBeVisible();
  click("返回修改");
  expect(screen.getByRole("textbox")).toHaveValue("请确认教室");
  expect(screen.getByRole("spinbutton")).toHaveValue(1);
  expect(screen.getByRole("spinbutton")).toBeDisabled();
  click("下一步：核对订单");
  expect(save).not.toHaveBeenCalled();
  click("确认免费报名");
  expect(await screen.findByText("报名已确认")).toBeVisible();
  expect(save).toHaveBeenCalledOnce();
  expect(save.mock.calls[0][0].get("quantity")).toBe("1");
  expect(save.mock.calls[0][0].get("child_id")).toBe("child");
  expect(screen.getByText("查看报名记录")).toHaveAttribute(
    "href",
    "/account/enrollments#order-abc",
  );
});
it("does not create a paid hold when checkout is not ready", () => {
  show(1999);
  click("下一步：核对订单");
  expect(screen.getByRole("alert")).toHaveTextContent("尚未下单");
  expect(screen.queryByText(/模拟支付/)).toBeNull();
  expect(save).not.toHaveBeenCalled();
});
it("asks for explicit waitlist consent and retries the same review", async () => {
  show(100, 0);
  save.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({
    ok: true,
    status: "waitlisted",
    enrollmentId: "two",
  });
  click("下一步：核对订单");
  expect(save).not.toHaveBeenCalled();
  click("确认加入候补");
  await screen.findByText("重试");
  click("重试");
  expect(await screen.findByText("已加入候补名单")).toBeVisible();
  expect(save.mock.calls[0][0].get("review_id")).toEqual(
    save.mock.calls[1][0].get("review_id"),
  );
  expect(save.mock.calls[1][0].get("waitlist")).toBe("yes");
});

it("preserves multiple places for an unlinked group", async () => {
  show();
  save.mockResolvedValue({ ok: true, enrollmentId: "g", status: "confirmed" });
  fireEvent.change(screen.getByRole("spinbutton"), { target: { value: "2" } });
  click("下一步：核对订单");
  click("返回修改");
  expect(screen.getByRole("spinbutton")).toHaveValue(2);
  click("下一步：核对订单");
  click("确认免费报名");
  await screen.findByText("报名已确认");
  expect(save.mock.calls[0][0].get("quantity")).toBe("2");
});

it("requires a child for packs and reviews a frozen list for a series", async () => {
  show(0, 2, { kind: "pack", size: 4, dates: [] });
  expect(screen.getByRole("button", { name: /下一步/ })).toBeDisabled();
  cleanup();
  const dates = ["one", "two"].map((id) => ({
    id,
    time: id + " 14:00",
    start: "",
    end: "",
    available: true,
    campus: null,
  }));
  show(0, 2, { kind: "term", size: null, dates });
  fireEvent.click(screen.getByRole("checkbox"));
  expect(screen.getByRole("button", { name: /下一步/ })).toBeDisabled();
  fireEvent.change(screen.getByRole("combobox"), {
    target: { value: "child" },
  });
  save.mockResolvedValue({
    ok: true,
    enrollmentId: "lesson",
    status: "confirmed",
  });
  click("下一步：核对订单");
  expect(screen.getByText("two 14:00")).toBeVisible();
  click("确认免费报名");
  await screen.findByText("报名已确认");
  expect(JSON.parse(save.mock.calls[0][0].get("series")).dates).toEqual(dates);
});
