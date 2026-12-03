import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function main() {
  // Query OpenAPI or insert a test record to see columns
  const res = await supabase.from('notifications').insert({}).select('*');
  console.log('insert empty to see error/columns:', res.error);
}

main().catch(console.error);
