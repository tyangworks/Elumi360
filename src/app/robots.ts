import { isTestCatalog } from "@/config/catalog";
import type { MetadataRoute } from "next";
import { serverEnv } from "@/config/env/server";

export default function robots(): MetadataRoute.Robots {
  const base = serverEnv.baseUrl.origin;
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/discover",
          "/providers",
          "/categories",
          "/for-providers",
          "/privacy",
          "/terms",
        ],
        disallow: ["/account/", "/admin/", "/provider/", "/api/"],
      },
    ],
    ...(isTestCatalog(serverEnv) ? {} : { sitemap: `${base}/sitemap.xml` }),
  };
}
