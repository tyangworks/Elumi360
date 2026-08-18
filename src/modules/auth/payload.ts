export type SignUpActionPayload = {
  email: string;
  password: string;
  confirmPassword: string;
  next?: string;
};

export type SignInActionPayload = {
  email: string;
  password: string;
  next?: string;
};

function formString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function optionalFormString(
  formData: FormData,
  name: string,
): string | undefined {
  const value = formString(formData, name);
  return value.length > 0 ? value : undefined;
}

export function signUpPayloadFromFormData(
  formData: FormData,
): SignUpActionPayload {
  return {
    email: formString(formData, "email"),
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
    next: optionalFormString(formData, "next"),
  };
}

export function signInPayloadFromFormData(
  formData: FormData,
): SignInActionPayload {
  return {
    email: formString(formData, "email"),
    password: formString(formData, "password"),
    next: optionalFormString(formData, "next"),
  };
}
