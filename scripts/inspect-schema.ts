import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { createClient } from '@supabase/supabase-js';

const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function check() {
  const { data: rajesh } = await s.from('doctors').select('id, full_name, primary_hospital_id').ilike('full_name', '%Rajesh%');
  console.log('Rajesh doctors:', rajesh);
}
check();
