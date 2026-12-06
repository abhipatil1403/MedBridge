import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://medbridge.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/hospitals",
          "/doctors",
          "/treatments",
          "/cost-comparison",
          "/book-flights",
          "/privacy-policy",
          "/terms-of-service",
          "/medical-disclaimer",
        ],
        disallow: [
          "/workspace/",
          "/profile/",
          "/ai/",
          "/consultations/",
          "/auth/",
          "/reset-password",
          "/ops/",
          "/admin/",
          "/patient/",
          "/provider/",
          "/partner/",
          "/compliance/",
          "/api/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
