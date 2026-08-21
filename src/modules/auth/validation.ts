import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(320, "Enter a valid email address.")
  .email("Enter a valid email address.");

const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(1024, "Password is too long.");

export const signUpSchema = z
  .object({ email, password, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password.").max(1024),
});

export const passwordRecoverySchema = z.object({ email });

export const passwordUpdateSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;

const signUpPayloadSchema = signUpSchema.extend({
  next: z.string().optional(),
});

const signInPayloadSchema = signInSchema.extend({
  next: z.string().optional(),
});

export function parseSignUpPayload(payload: unknown) {
  return signUpPayloadSchema.safeParse(payload);
}

export function parseSignInPayload(payload: unknown) {
  return signInPayloadSchema.safeParse(payload);
}

export function parsePasswordUpdatePayload(payload: unknown) {
  return passwordUpdateSchema.safeParse(payload);
}

export function parsePasswordRecoveryPayload(payload: unknown) {
  return passwordRecoverySchema.safeParse(payload);
}
