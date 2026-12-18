export function config() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return url && key ? { url, key } : null;
}
export function destination(value: unknown) {
  if (
    value === "/check-in" ||
    (typeof value === "string" &&
      /^\/check-in\/events\/[0-9a-f-]{36}$/.test(value))
  )
    return value;
  return value === "/dashboard/events/new" ? value : "/dashboard";
}
