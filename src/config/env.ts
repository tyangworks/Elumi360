const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

if (
  appUrl &&
  (!URL.canParse(appUrl) || !/^https?:$/.test(new URL(appUrl).protocol))
) {
  throw new Error(
    `Invalid NEXT_PUBLIC_APP_URL: ${appUrl}. It must be an http or https URL.`,
  );
}

export const env = {
  APP_URL: appUrl,
} as const;
