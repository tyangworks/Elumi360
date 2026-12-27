import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { getMessages } from "@/lib/i18n/messages";
import { ProgramManager } from "@/modules/programs/components/program-manager";
import {
  parseProgramPayload,
  type ProgramWithLocations,
} from "@/modules/programs/types";
import { SessionManager } from "@/modules/sessions/components/session-manager";
import { parseSessionPayload } from "@/modules/sessions/types";
import { ProviderPortalForm } from "../portal-form";
import ProviderClaimsPage from "@/app/account/provider-claims/page";

const api = vi.hoisted(() => ({
  pricing: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  register: vi.fn(),
  push: vi.fn(),
  claims: vi.fn(),
  session: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: api.push }) }));
vi.mock("@/modules/programs/actions", () => ({
  changeFreeEnrollment: api.pricing,
  createProgram: api.create,
  updateProgram: api.update,
}));
vi.mock("@/modules/sessions/actions", () => ({ createSession: api.session }));
vi.mock("../portal-actions", () => ({ createManagedProvider: api.register }));
vi.mock("@/lib/i18n/server", () => ({
  getRequestMessages: async () => ({ messages: getMessages("en") }),
}));
vi.mock("@/modules/auth/server", () => ({
  getVerifiedAuthClaims: async () => ({ sub: "owner" }),
}));
vi.mock("../server", () => ({
  getPublicProviderById: async () => ({
    status: "found",
    provider: { id: "a", name: "Arts", slug: "arts" },
  }),
}));
vi.mock("../claim/server", () => ({ getCurrentProviderClaims: api.claims }));
vi.mock("../claim/actions", () => ({
  submitProviderClaim: vi.fn(),
  resubmitProviderClaim: vi.fn(),
}));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const program = {
  id: "art",
  title_en: "Art",
  title_zh: "绘画",
  skill_level: "Beginner",
  description_en: "Studio practice",
  description_zh: "基础练习",
  activity_category_id: "cat",
  slug: "art",
  location_ids: [],
  status: "published",
  updated_at: "version",
  price_cents: 300,
} as unknown as ProgramWithLocations;
const props = {
  providerId: "studio",
  locale: "en",
  messages: getMessages("en"),
  programs: [program],
  locations: [],
  error: false,
};
function show() {
  render(
    <ProgramManager
      {...props}
      categories={[{ id: "cat", name_en: "Arts", name_zh: "艺术" }]}
    />,
  );
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}
function set(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}
it("opens the existing profile if classifications failed after registration", async () => {
  api.register.mockResolvedValue({ status: "taxonomy_error", id: "studio" });
  const { container } = render(
    <ProviderPortalForm messages={props.messages} />,
  );
  fireEvent.submit(container.querySelector("form")!);
  expect(await screen.findByRole("link")).toHaveAttribute(
    "href",
    "/provider/studio/profile",
  );
  expect(container.querySelector("form")).toBeNull();
});
it("keeps registration data after network interruption and opens the new workspace on retry", async () => {
  api.register
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce({ status: "success", id: "studio" });
  const { container } = render(
    <ProviderPortalForm messages={props.messages} />,
  );
  const name = container.querySelector("input[name=name]")!;
  fireEvent.change(name, { target: { value: "My studio" } });
  fireEvent.submit(container.querySelector("form")!);
  await screen.findByRole("alert");
  expect(name).toHaveValue("My studio");
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: props.messages.providerPortalSave }),
    ).toBeEnabled(),
  );
  fireEvent.submit(container.querySelector("form")!);
  await waitFor(() =>
    expect(api.push).toHaveBeenCalledWith("/provider/studio"),
  );
});
it.each(["pending", "under_review", "needs_information", "approved"])(
  "routes %s claims to history without another application",
  async (status) => {
    const provider = "123e4567-e89b-12d3-a456-426614174000";
    api.claims.mockResolvedValue({
      claims: [
        {
          id: "one",
          provider_id: provider,
          status,
          created_at: "2026-01-01",
          updated_at: "2026-01-01",
          decision_reason: "Please clarify",
          relationship_declaration: "Director",
        },
      ],
      error: false,
    });
    render(
      await ProviderClaimsPage({ searchParams: Promise.resolve({ provider }) }),
    );
    expect(
      screen.queryByText(props.messages.providerClaimRequirements),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: /Your claim requests/i }),
    ).toHaveAttribute("href", "#claim-one");
    if (status === "needs_information")
      expect(
        screen.getByTestId("provider-claim-resubmission-one"),
      ).toBeVisible();
  },
);
it("copies service details without identity, payment or enrollment state", async () => {
  api.create.mockResolvedValue({ status: "success" });
  show();
  click("Copy program");
  expect(screen.getByLabelText("English title")).toHaveValue("");
  set("English title", "New art");
  set("Chinese title", "新绘画");
  click("Save program");
  await waitFor(() => expect(api.create).toHaveBeenCalledOnce());
  const data = api.create.mock.calls[0][1] as FormData;
  expect(parseProgramPayload(data)).toMatchObject({
    title_en: "New art",
    description_en: "Studio practice",
    skill_level: "Beginner",
    slug: null,
  });
  for (const key of ["slug", "price_cents", "status", "id"])
    expect(data.has(key)).toBe(false);
  expect(api.update).not.toHaveBeenCalled();
});
it("keeps edits after a conflict, preserves descriptions and blocks concurrent publication", async () => {
  api.update.mockResolvedValue({ status: "conflict" });
  show();
  click("Edit program");
  set("English title", "Revised");
  expect(screen.getByRole("button", { name: "Unpublish" })).toBeDisabled();
  click("Save program");
  await screen.findByText(/This program changed/);
  expect(screen.getByLabelText("English title")).toHaveValue("Revised");
  expect(parseProgramPayload(api.update.mock.calls[0][3])).toMatchObject({
    slug: "art",
    description_zh: "基础练习",
    skill_level: "Beginner",
  });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled(),
  );
  click("Cancel");
  expect(screen.queryByLabelText("English title")).toBeNull();
});
it("filters programs by level and links directly to scheduling", () => {
  show();
  set("Search programs", "advanced");
  expect(screen.getByText("No matching programs.")).toBeVisible();
  set("Search programs", "beginner");
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "/provider/studio/sessions#program-art",
  );
});
it("passes recurrence limits to the existing session parser", async () => {
  api.session.mockResolvedValue({ status: "success" });
  render(<SessionManager {...props} sessions={[]} />);
  click("Add session");
  set("Title (English)", "Winter");
  set("Title (简体中文)", "冬季");
  set("Repeat", "weekly");
  set("Repeat interval", "2");
  set("Maximum occurrences", "8");
  fireEvent.click(screen.getByLabelText("Monday"));
  click("Save session");
  await waitFor(() => expect(api.session).toHaveBeenCalledOnce());
  expect(
    parseSessionPayload(api.session.mock.calls[0][2])?.recurrence,
  ).toMatchObject({
    frequency: "weekly",
    interval: 2,
    max_occurrences: 8,
    weekdays: ["monday"],
  });
});

it("requires a location name instead of silently dropping a partial address", () => {
  const { container } = render(
    <ProviderPortalForm messages={props.messages} />,
  );
  fireEvent.change(
    container.querySelector("input[name=initial_location_city]")!,
    { target: { value: "Toronto" } },
  );
  fireEvent.submit(container.querySelector("form")!);
  expect(api.register).not.toHaveBeenCalled();
  expect(
    container.querySelector("input[name=initial_location_name]"),
  ).toBeInvalid();
});
it("requires explicit confirmation before enabling a free program", async () => {
  api.pricing.mockResolvedValue({ status: "success" });
  render(
    <ProgramManager
      {...props}
      programs={[{ ...program, price_cents: null }]}
      categories={[]}
    />,
  );
  click("Set free enrollment");
  click("Cancel");
  expect(api.pricing).not.toHaveBeenCalled();
  click("Set free enrollment");
  click("Confirm change");
  await screen.findByText("Enrollment setting saved.");
  expect(api.pricing).toHaveBeenCalledExactlyOnceWith(
    "art",
    "studio",
    "version",
    true,
  );
});
it("does not offer to override an existing paid price", () => {
  show();
  expect(screen.queryByText("Set free enrollment")).toBeNull();
  expect(screen.queryByText("Remove free default")).toBeNull();
});
