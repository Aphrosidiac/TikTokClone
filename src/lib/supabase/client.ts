import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

function createMockQueryBuilder() {
  const noopResponse = { data: null, error: null, count: null, status: 200, statusText: "OK" };
  const builder: Record<string, unknown> = {};
  const methods = [
    "select", "insert", "update", "upsert", "delete",
    "eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike",
    "is", "in", "contains", "containedBy", "range",
    "match", "not", "or", "and", "filter",
    "order", "limit", "offset", "single", "maybeSingle",
    "csv", "returns", "throwOnError",
  ];
  for (const method of methods) {
    builder[method] = (..._args: unknown[]) => builder;
  }
  builder.then = (resolve: (value: unknown) => void) => {
    resolve(noopResponse);
  };
  return builder;
}

function createMockClient(): SupabaseClient {
  const noopResponse = { data: null, error: null, count: null, status: 200, statusText: "OK" };
  const configMsg = "Supabase not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local";

  return {
    auth: {
      getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      getSession: () => Promise.resolve({ data: { session: null }, error: null }),
      signInWithPassword: () => Promise.resolve({ data: { user: null, session: null }, error: { message: configMsg } }),
      signUp: () => Promise.resolve({ data: { user: null, session: null }, error: { message: configMsg } }),
      signOut: () => Promise.resolve({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    storage: {
      from: () => ({
        upload: () => Promise.resolve({ data: null, error: { message: "Supabase not configured" } }),
        getPublicUrl: () => ({ data: { publicUrl: "" } }),
      }),
    },
    from: () => createMockQueryBuilder(),
    rpc: () => Promise.resolve(noopResponse),
  } as unknown as SupabaseClient;
}

export function createClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || !supabaseUrl.startsWith("http")) {
    return createMockClient();
  }

  if (!client) {
    client = createBrowserClient(supabaseUrl, supabaseAnonKey);
  }
  return client;
}
