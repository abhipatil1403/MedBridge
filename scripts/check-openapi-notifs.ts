import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

async function main() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/?apikey=${process.env.SUPABASE_SERVICE_ROLE_KEY}`);
  const spec = await res.json();
  console.log('notifications schema properties:', spec.definitions?.notifications?.properties);
  console.log('notifications required:', spec.definitions?.notifications?.required);
}

main().catch(console.error);
