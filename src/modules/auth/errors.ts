export const AUTH_MESSAGES = {
  invalidCredentials: "Email or password is incorrect.",
  unavailable: "Authentication is temporarily unavailable. Try again.",
  signupFailed: "We could not create your account. Try again.",
} as const;

export type AuthFieldErrors = Partial<
  Record<"email" | "password" | "confirmPassword", string[]>
>;

export type AuthActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: AuthFieldErrors;
  redirectTo?: string;
};

export const idleAuthState: AuthActionState = { status: "idle" };

export function validationFieldErrors(error: {
  flatten: () => { fieldErrors: AuthFieldErrors };
}): AuthActionState {
  return { status: "error", fieldErrors: error.flatten().fieldErrors };
}

export function safeAuthErrorState(message: string): AuthActionState {
  return { status: "error", message };
}
