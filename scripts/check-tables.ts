import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function main() {
  const { data: notifData, error: notifError } = await supabase.from('notifications').select('*').limit(1);
  console.log('notifications check:', { error: notifError?.message, data: notifData });

  // Check cases columns
  const { data: caseSample } = await supabase.from('cases').select('*').limit(1).single();
  if (caseSample) {
    console.log('cases sample keys:', Object.keys(caseSample));
  }

  // Check user_profiles sample
  const { data: userSample } = await supabase.from('user_profiles').select('*').limit(1).single();
  if (userSample) {
    console.log('user_profiles keys:', Object.keys(userSample));
  }
}

main().catch(console.error);
