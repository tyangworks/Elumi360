"use server";
import { revalidatePath } from "next/cache";
import {
  createProviderForOwner,
  updateProviderForMember,
  assignProviderTaxonomyForMember,
} from "./portal-server";
import { providerPortalPayload } from "./portal";

export async function createManagedProvider(formData: FormData) {
  const payload = providerPortalPayload(formData);
  if (!payload) return { status: "invalid" as const };
  const result = await createProviderForOwner(payload);
  if (result.status === "success") {
    const values = (key: string) =>
      formData
        .getAll(key)
        .filter((value): value is string => typeof value === "string");
    const taxonomyResult = await assignProviderTaxonomyForMember(
      result.id,
      values("provider_type_ids"),
      values("activity_category_ids"),
    );
    revalidatePath("/provider");
    if (taxonomyResult.status !== "success")
      return { status: "taxonomy_error" as const, id: result.id };
  }
  return result;
}

export async function updateManagedProvider(
  id: string,
  expected: string,
  formData: FormData,
) {
  const payload = providerPortalPayload(formData, { includeSlug: false });
  if (!payload) return { status: "invalid" as const };
  const result = await updateProviderForMember(id, payload, expected);
  if (result.status === "success") {
    revalidatePath("/provider");
    revalidatePath("/providers");
  }
  return result;
}

export async function updateManagedProviderTaxonomy(formData: FormData) {
  const providerId = formData.get("provider_id");
  if (typeof providerId !== "string") return { status: "error" as const };
  const values = (key: string) =>
    formData
      .getAll(key)
      .filter((value): value is string => typeof value === "string");
  const result = await assignProviderTaxonomyForMember(
    providerId,
    values("provider_type_ids"),
    values("activity_category_ids"),
  );
  if (result.status === "success") revalidatePath(`/provider/${providerId}`);
  return result;
}
