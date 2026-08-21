import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";

const [email, password] = process.argv.slice(2);
if (!email || !password) throw new Error("Email and password are required.");
const env = Object.fromEntries(
  (await readFile(".env.local", "utf8"))
    .split(/\r?\n/u)
    .map((line) => line.match(/^([A-Z0-9_]+)=(.*)$/u))
    .filter((match) => match)
    .map((match) => [match[1], match[2]]),
);
const client = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const { error } = await client.auth.signUp({ email, password });
if (error && !/already registered/i.test(error.message))
  throw new Error("Local E2E user setup failed.");
