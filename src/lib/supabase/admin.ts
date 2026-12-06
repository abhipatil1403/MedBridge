import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (process.env.VERCEL_ENV === "preview") {
  const productionHost = process.env.MEDBRIDGE_PRODUCTION_DB_HOST;
  if (!productionHost || new URL(supabaseUrl).hostname === productionHost)
    throw new Error(
      "Preview deployments require a separate staging database and MEDBRIDGE_PRODUCTION_DB_HOST. Production patient data is blocked.",
    );
}

if (!supabaseUrl || !supabaseServiceKey) {
  console.warn("Missing Supabase Service Role Key or URL in admin client");
}

export const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);
