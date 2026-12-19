import { MetadataRoute } from "next";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { recoveryPackages } from "@/data/recovery-packages";
import { recoveryStories } from "@/data/landing-page";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://medbridge.in";

  // Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/hospitals`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/doctors`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/treatments`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/cost-comparison`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/book-flights`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms-of-service`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/medical-disclaimer`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  // Fetch all hospital slugs
  const { data: hospitals } = await supabaseAdmin
    .from("hospitals")
    .select("slug, updated_at")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed");

  const hospitalRoutes: MetadataRoute.Sitemap = (hospitals || [])
    .filter((h) => Boolean(h.slug))
    .map((h) => ({
      url: `${baseUrl}/hospital/${h.slug}`,
      lastModified: h.updated_at ? new Date(h.updated_at) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  // Fetch all doctor slugs
  const { data: doctors } = await supabaseAdmin
    .from("doctors")
    .select("slug, updated_at")
    .eq("is_active", true)
    .is("deleted_at", null)
    .neq("compliance", "BLOCKED")
    .neq("verification", "Disputed");

  const doctorRoutes: MetadataRoute.Sitemap = (doctors || [])
    .filter((d) => Boolean(d.slug))
    .map((d) => ({
      url: `${baseUrl}/doctor/${d.slug}`,
      lastModified: d.updated_at ? new Date(d.updated_at) : new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  const careRoutes: MetadataRoute.Sitemap = [
    "/about-us", "/medical-visa", "/recovery-packages", "/neuro-rehab", "/patient-stories",
    ...recoveryPackages.map(p => `/recovery-packages/${p.slug}`),
    ...recoveryStories.map(s => `/patient-stories/${s.id}`),
  ].map(route => ({ url: `${baseUrl}${route}`, changeFrequency: "monthly" as const, priority: 0.6 }));
  return [...staticRoutes, ...careRoutes, ...hospitalRoutes, ...doctorRoutes];
}
