import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { StudentList } from "./list";
import type { StudentRecord } from "./board";
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("./action", () => ({ changeStudent: vi.fn() }));
afterEach(cleanup);
const row: StudentRecord = {
  id: "abcdef",
  tag: "river1",
  child: "River",
  course: "Art",
  session: "Spring",
  zh: null,
  sessionZh: null,
  campus: "North",
  time: "2027-01-02",
  status: "confirmed",
  mark: "unmarked",
  state: "none",
  origin: null,
  feedback: null,
  token: "one",
  open: true,
  options: [],
};
it("filters siblings independently and protects attended lessons from transfer", () => {
  render(
    <StudentList
      mode="family"
      zh={false}
      rows={[
        row,
        {
          ...row,
          id: "other",
          tag: "sky2",
          child: "Sky",
          mark: "present",
          feedback: "Excellent work",
          open: false,
        },
      ]}
    />,
  );
  expect(screen.getAllByText("Request student leave")).toHaveLength(1);
  fireEvent.change(screen.getByLabelText("Filter by child"), {
    target: { value: "sky2" },
  });
  expect(screen.getByText("Excellent work")).toBeVisible();
  expect(screen.queryByText("Transfer lesson")).toBeNull();
  expect(screen.queryByText(/River · Art/)).toBeNull();
});
it("keeps pending leave separate from transfer and feedback controls", () => {
  render(
    <StudentList mode="family" zh rows={[{ ...row, state: "pending" }]} />,
  );
  expect(screen.getByText("撤销请假")).toBeVisible();
  expect(screen.queryByText("转班或换课次")).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
});

it("uses trial rescheduling only for an open trial within the transfer window", () => {
  const { rerender } = render(
    <StudentList
      mode="family"
      zh={false}
      rows={[{ ...row, trial: true, canMove: true }]}
    />,
  );
  expect(screen.getByText("Reschedule trial")).toBeInTheDocument();
  expect(screen.queryByText("Transfer lesson")).toBeNull();
  rerender(
    <StudentList
      mode="family"
      zh={false}
      rows={[{ ...row, trial: true, canMove: false }]}
    />,
  );
  expect(screen.queryByText("Reschedule trial")).toBeNull();
});
