"use server";

import { revalidatePath } from "next/cache";
import {
  createActivityCategory,
  createProviderType,
  createTaxonomyAlias,
  deprecateTaxonomyItem,
  assignProviderTaxonomy,
  renameTaxonomyItem,
} from "./server";

export async function createCategoryAction(formData: FormData) {
  const result = await createActivityCategory(
    Object.fromEntries(formData.entries()),
  );
  if (result === "success") revalidatePath("/admin/taxonomy");
  return result;
}

export async function createProviderTypeAction(formData: FormData) {
  const result = await createProviderType(
    Object.fromEntries(formData.entries()),
  );
  if (result === "success") revalidatePath("/admin/taxonomy");
  return result;
}

export async function createAliasAction(formData: FormData) {
  const result = await createTaxonomyAlias(
    Object.fromEntries(formData.entries()),
  );
  if (result === "success") revalidatePath("/admin/taxonomy");
  return result;
}

export async function deprecateTaxonomyAction(formData: FormData) {
  const result = await deprecateTaxonomyItem(
    formData.get("kind") === "type" ? "type" : "category",
    formData.get("id"),
    formData.get("successor_id"),
    formData.get("expected_updated_at"),
  );
  if (result === "success") revalidatePath("/admin/taxonomy");
  return result;
}

export async function renameTaxonomyAction(formData: FormData) {
  const result = await renameTaxonomyItem(
    formData.get("kind") === "type" ? "type" : "category",
    formData.get("id"),
    formData.get("name_en"),
    formData.get("name_zh"),
    formData.get("expected_updated_at"),
  );
  if (result === "success") revalidatePath("/admin/taxonomy");
  return result;
}

export async function assignProviderTaxonomyAction(formData: FormData) {
  const parseIds = (values: FormDataEntryValue[]) =>
    values.flatMap((value) =>
      typeof value === "string"
        ? value
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
    );
  return assignProviderTaxonomy(
    formData.get("provider_id"),
    parseIds(formData.getAll("provider_type_ids")),
    parseIds(formData.getAll("activity_category_ids")),
  );
}
