export type ProfileFieldErrors = Partial<
  Record<
    "displayName" | "contactPhone" | "preferredLanguage" | "timezone",
    string[]
  >
>;

export type ProfileActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: ProfileFieldErrors;
};

export const idleProfileState: ProfileActionState = { status: "idle" };

export function profileValidationErrors(error: {
  flatten: () => { fieldErrors: ProfileFieldErrors };
}): ProfileActionState {
  return { status: "error", fieldErrors: error.flatten().fieldErrors };
}

export function profileSafeError(): ProfileActionState {
  return {
    status: "error",
    message: "We could not save your profile. Try again.",
  };
}
