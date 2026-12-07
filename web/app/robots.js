export default function robots() {
  return { rules: [{ userAgent: "*", allow: "/", disallow: "/api/" }], sitemap: "https://zerobots.network/sitemap.xml" };
}
