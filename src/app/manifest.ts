import type { MetadataRoute } from "next";

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pizzahub.example").replace(/\/$/, "");

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PizzaHub — Artisanal Pizza Ordering",
    short_name: "PizzaHub",
    description:
      "Discover local pizzerias, browse admin-reviewed menus, schedule Cash on Delivery orders, and manage kitchens.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF7F2",
    theme_color: "#C83222",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      { name: "Browse Menu", url: "/browse-menu" },
      { name: "Order Cart", url: "/cart" },
      { name: "Favorites", url: "/favorites" },
    ],
  };
}

export const dynamic = "force-static";
export const revalidate = 86400;
