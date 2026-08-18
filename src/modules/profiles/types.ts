export type Profile = {
  id: string;
  display_name: string | null;
  created_at: string;
  updated_at: string;
};

export type ProfileUpdate = Pick<Profile, "display_name">;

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
