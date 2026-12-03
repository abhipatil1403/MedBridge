import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const accounts = [
  {
    email: "patient@medbridge.com",
    role: "patient",
    name: "MedBridge Patient",
    portal: "/patient/cases",
  },
  {
    email: "operations@medbridge.com",
    role: "coordinator",
    name: "MedBridge Operations",
    portal: "/ops/cases",
  },
  {
    email: "provider@medbridge.com",
    role: "provider_owner",
    name: "MedBridge Provider",
    portal: "/provider",
  },
  {
    email: "compliance@medbridge.com",
    role: "compliance_reviewer",
    name: "MedBridge Compliance",
    portal: "/compliance",
  },
  {
    email: "partner@medbridge.com",
    role: "local_partner",
    name: "MedBridge Ground Partner",
    portal: "/partner",
  },
  {
    email: "admin@medbridge.com",
    role: "admin",
    name: "MedBridge Administrator",
    portal: "/admin",
  },
];

async function main() {
  if (!process.argv.includes("--apply")) {
    console.table(
      accounts.map(({ email, role, portal }) => ({ email, role, portal })),
    );
    console.log(
      "Read-only plan. Set MEDBRIDGE_ROLE_PASSWORD and use --apply to provision these accounts.",
    );
    return;
  }
  const password = process.env.MEDBRIDGE_ROLE_PASSWORD;
  if (!password || password.length < 8)
    throw new Error(
      "Set MEDBRIDGE_ROLE_PASSWORD to a password of at least 8 characters.",
    );
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error("Supabase URL and service-role key are required.");
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const users = new Map();
  for (let page = 1; ; page++) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw error;
    for (const user of data.users)
      if (user.email) users.set(user.email.toLowerCase(), user);
    if (data.users.length < 1000) break;
  }
  const { data: profiles, error: profileReadError } = await client
    .from("user_profiles")
    .select("id,email")
    .in(
      "email",
      accounts.map((a) => a.email),
    );
  if (profileReadError) throw profileReadError;
  // Never attach a new Auth identity to an unrelated or seeded profile UUID.
  for (const profile of profiles || []) {
    if (users.get(profile.email?.toLowerCase())?.id !== profile.id) {
      throw new Error(
        "An existing profile needs an explicit identity migration before provisioning: " +
          profile.email,
      );
    }
  }
  let hospitalQuery = client
    .from("hospitals")
    .select("id,name,compliance,verification");
  hospitalQuery = process.env.MEDBRIDGE_PROVIDER_HOSPITAL_ID
    ? hospitalQuery.eq("id", process.env.MEDBRIDGE_PROVIDER_HOSPITAL_ID)
    : hospitalQuery.ilike("name", "BLK-Max Super Speciality Hospital");
  const { data: hospital, error: hospitalError } = await hospitalQuery.single();
  if (
    hospitalError ||
    !hospital ||
    hospital.compliance === "BLOCKED" ||
    hospital.verification === "Disputed"
  ) {
    throw new Error(
      "A valid provider hospital is required. Set MEDBRIDGE_PROVIDER_HOSPITAL_ID if needed.",
    );
  }
  for (const account of accounts) {
    let user = users.get(account.email);
    let action = "existing account";
    if (!user) {
      const { data, error } = await client.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: account.name },
      });
      if (error) throw new Error(account.email + ": " + error.message);
      user = data.user;
      action = "created";
    } else if (process.argv.includes("--reset-passwords")) {
      const { error } = await client.auth.admin.updateUserById(user.id, {
        password,
        email_confirm: true,
      });
      if (error) throw new Error(account.email + ": " + error.message);
      action = "password updated";
    }
    const payload = {
      id: user.id,
      email: account.email,
      full_name: account.name,
      role: account.role,
      is_active: true,
      preferred_language: "English",
      country: "India",
      ...(account.role === "provider_owner"
        ? { affiliated_hospital_id: hospital.id }
        : {}),
    };
    const { data: profile, error } = await client
      .from("user_profiles")
      .upsert(payload, { onConflict: "id" })
      .select("id,email,role,affiliated_hospital_id")
      .single();
    if (error) throw new Error(account.email + " profile: " + error.message);
    if (profile.id !== user.id || profile.role !== account.role)
      throw new Error("Role verification failed: " + account.email);
    console.log(
      JSON.stringify({
        email: account.email,
        role: profile.role,
        portal: account.portal,
        action,
      }),
    );
  }
  console.log(
    "All six Auth identities and database roles verified. Provider hospital: " +
      hospital.name,
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
