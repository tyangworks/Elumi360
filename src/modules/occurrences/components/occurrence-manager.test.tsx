import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { getMessages } from "@/lib/i18n/messages";
import { InventoryManager } from "@/modules/inventory/components/inventory-manager";
import type { InventoryRow } from "@/modules/inventory/types";
import type { SessionWithLocations } from "@/modules/sessions/types";
import type { OccurrenceRow } from "../types";
import { OccurrenceManager } from "./occurrence-manager";
const cancel = vi.hoisted(() => vi.fn());
vi.mock("../actions", () => ({ changeOccurrenceStatus: cancel }));
vi.mock("@/modules/inventory/actions", () => ({
  createInventory: vi.fn(),
  updateInventory: vi.fn(),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const slot = {
  id: "slot",
  session_id: "winter",
  timezone: "Asia/Tokyo",
  status: "scheduled",
  starts_at: "2027-01-04T17:00:00Z",
  ends_at: "2027-01-04T18:00:00Z",
  updated_at: "v1",
} as OccurrenceRow;
const props = {
  providerId: "studio",
  locale: "en",
  messages: getMessages("en"),
  occurrences: [slot],
  error: false,
};
function show() {
  render(
    <OccurrenceManager
      {...props}
      sessions={[
        {
          id: "winter",
          title_en: "Art",
          location_ids: [],
        } as unknown as SessionWithLocations,
      ]}
      locations={[]}
    />,
  );
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
it("renders the class date in the venue timezone and links the matching slot", () => {
  show();
  const time = new Date(slot.starts_at).toLocaleString("en", {
    timeZone: "Asia/Tokyo",
    dateStyle: "medium",
    timeStyle: "short",
  });
  expect(screen.getByText(/Asia\/Tokyo/).textContent).toContain(time);
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "/provider/studio/inventory#slot-slot",
  );
});
it("lets staff back out of cancellation and reports a failed write", async () => {
  cancel.mockResolvedValue({ status: "conflict" });
  show();
  click("Cancel class");
  click("Keep class");
  expect(cancel).not.toHaveBeenCalled();
  click("Cancel class");
  click("Confirm cancellation");
  await screen.findByText(/Cancellation failed/);
  expect(cancel).toHaveBeenCalledExactlyOnceWith(
    "slot",
    "studio",
    "v1",
    "cancelled",
    "Cancelled by provider",
  );
});
it("counts all occupied places toward the minimum capacity", () => {
  render(
    <InventoryManager
      {...props}
      inventory={[
        {
          id: "i",
          occurrence_id: "slot",
          held_count: 1,
          reserved_count: 2,
          confirmed_count: 3,
          capacity: 9,
        } as InventoryRow,
      ]}
    />,
  );
  const capacity = screen.getByLabelText("Capacity");
  expect(capacity).toHaveAttribute("min", "6");
  fireEvent.change(capacity, { target: { value: "5" } });
  expect(capacity).toBeInvalid();
});
it("disables capacity changes on cancelled dates", () => {
  render(
    <InventoryManager
      {...props}
      occurrences={[{ ...slot, status: "cancelled" }]}
      inventory={[]}
    />,
  );
  expect(screen.getByRole("button", { name: "Add Inventory" })).toBeDisabled();
});
