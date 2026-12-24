import type { MetadataRoute } from "next";
import { PIZZA_CATEGORIES } from "@/types";

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pizzahub.example").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes = ["", "/browse-menu", "/favorites", "/cart"].map((path) => ({
    url: `${BASE_URL}${path || "/"}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const categoryRoutes = PIZZA_CATEGORIES.map((cat) => ({
    url: `${BASE_URL}/browse-menu?category=${encodeURIComponent(cat)}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes];
}
