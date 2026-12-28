import type { Database } from "@/types/database.types";
export type HomeAddress = Partial<
  Pick<
    Database["public"]["Tables"]["profiles"]["Row"],
    | "address_line1"
    | "address_line2"
    | "city"
    | "region"
    | "postal_code"
    | "country"
  >
>;
export type Profile = HomeAddress & {
  id: string;
  display_name: string | null;
  contact_phone: string | null;
  preferred_language: string;
  timezone: string;
  created_at: string;
  updated_at: string;
};

export type ProfileUpdate = HomeAddress &
  Pick<
    Profile,
    "display_name" | "contact_phone" | "preferred_language" | "timezone"
  >;

type QueryResult<T> = Promise<{
  data: T;
  error: { message: string } | null;
}>;

export type ProfileTable = {
  select(columns: string): {
    eq(
      column: "id",
      value: string,
    ): {
      maybeSingle(): QueryResult<Profile | null>;
    };
  };
  update(values: ProfileUpdate): {
    eq(
      column: "id",
      value: string,
    ): {
      select(columns: string): {
        maybeSingle(): QueryResult<Profile | null>;
      };
    };
  };
};

export type ProfileClient = {
  from(table: "profiles"): ProfileTable;
};

export function getProfilesTable(client: unknown): ProfileTable {
  return (client as ProfileClient).from("profiles");
}
