import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { InquiryReplyForm } from "./inquiry-form";

const deps = vi.hoisted(() => ({ refresh: vi.fn(), reply: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: deps.refresh }),
}));
vi.mock("../actions", () => ({ replyInquiryAction: deps.reply }));
it("retains the draft after network failure and clears it after retry", async () => {
  deps.reply
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({ ok: true });
  render(<InquiryReplyForm inquiryId="one" providerId="two" locale="en" />);
  const field = screen.getByRole("textbox");
  const submit = screen.getByRole("button", { name: "Reply" });
  fireEvent.change(field, { target: { value: "Please come tomorrow" } });
  fireEvent.click(submit);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(field).toHaveValue("Please come tomorrow");
  expect(deps.refresh).not.toHaveBeenCalled();
  await waitFor(() => expect(submit).toBeEnabled());
  fireEvent.click(submit);
  await waitFor(() => expect(deps.refresh).toHaveBeenCalledOnce());
  expect(field).toHaveValue("");
});
