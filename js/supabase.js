
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const url = SUPABASE_URL?.trim();
const key = SUPABASE_ANON_KEY?.trim();

const configured =
  typeof url === "string" &&
  url.startsWith("https://") &&
  !url.includes("YOUR-PROJECT-ID") &&
  typeof key === "string" &&
  key.length > 30 &&
  !key.includes("YOUR_SUPABASE");

if (!configured) {
  console.error("Supabase configuration is incomplete.", {
    urlPresent: Boolean(url),
    urlValid: Boolean(url?.startsWith("https://")),
    keyPresent: Boolean(key),
    keyLength: key?.length ?? 0,
    hasPlaceholder: key?.includes("YOUR_SUPABASE") ?? false
  });
}

if (!window.supabase?.createClient) {
  console.error("Supabase JavaScript library was not loaded.");
}

export const supabase =
  configured && window.supabase?.createClient
    ? window.supabase.createClient(url, key)
    : null;

export const isConfigured = Boolean(supabase);
