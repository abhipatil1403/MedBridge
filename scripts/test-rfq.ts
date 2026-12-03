import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

async function test() {
  const { data: testCase } = await supabase.from('cases').select('id').eq('case_number', 'MB-2026-0891').single();
  const { data: blk } = await supabase.from('hospitals').select('id').ilike('name', '%BLK%').single();
  const { data: doc } = await supabase.from('doctors').select('id').ilike('full_name', '%Rajesh Sharma%').single();

  console.log('Inserting with select...');
  const res = await supabase.from('quote_requests').insert({
    case_id: testCase?.id,
    hospital_id: blk?.id,
    preferred_doctor_id: doc?.id,
    clinical_notes_for_hospital: 'Test note',
    status: 'pending_hospital',
  }).select('*, hospital:hospitals(*), preferred_doctor:doctors(*)').single();

  console.log('Error:', res.error);
  console.log('Data ID:', res.data?.id);
}

test();
