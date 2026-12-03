import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

async function testStorage() {
  const filePath = `cases/test-case/${Date.now()}-sample.txt`;
  const fileContent = Buffer.from('Patient Clinical Report: Coronary Artery Disease with 85% LAD stenosis.');
  
  const { data: uploadData, error: uploadErr } = await supabase.storage
    .from('case-vault')
    .upload(filePath, fileContent, {
      contentType: 'text/plain',
      upsert: true,
    });
  
  console.log('Upload result:', uploadData, 'Error:', uploadErr);

  const { data: signedData, error: signErr } = await supabase.storage
    .from('case-vault')
    .createSignedUrl(filePath, 3600);

  console.log('Signed URL:', signedData?.signedUrl, 'Error:', signErr);
}

testStorage().catch(console.error);
