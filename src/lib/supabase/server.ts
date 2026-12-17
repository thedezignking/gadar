import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { config } from "./config";
import { redirect } from "next/navigation";

export async function supabase() {
  const env = config();
  if (!env) return null;
  const jar = await cookies();
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(items) {
        for (const { name, value, options } of items)
          jar.set(name, value, options);
      },
    },
  });
}

export async function currentUser() {
  const env = config();
  if (!env) return null;
  const jar = await cookies();
  if (!jar.getAll().some((c) => c.name.startsWith("sb-"))) return null;
  // The proxy refreshes cookies before server components run.
  const db = createServerClient(env.url, env.key, {
    cookies: { getAll: () => jar.getAll(), setAll() {} },
  });
  const { data } = await db.auth.getUser();
  return data.user;
}
export async function requireUser(path: string) {
  const user = await currentUser();
  if (!user) redirect("/login?next=" + encodeURIComponent(path));
  return user;
}
