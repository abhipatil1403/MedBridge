import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const { data, error } = await supabase.storage.listBuckets();
  console.log('Buckets:', data?.map(b => b.name), 'Error:', error);
  const hasVault = data?.some(b => b.name === 'case-vault');
  if (!hasVault) {
    const res = await supabase.storage.createBucket('case-vault', { public: false });
    console.log('Create case-vault bucket result:', res);
  } else {
    console.log('case-vault bucket already exists!');
  }
}

main().catch(console.error);
