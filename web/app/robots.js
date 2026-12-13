export default function robots() {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/brand/"] }], sitemap: "https://zerobots.network/sitemap.xml" };
}
