export default function sitemap() {
  return ["", "/app", "/demo", "/agents", "/judges", "/contracts", "/create", "/c/0", "/c/1"].map((p) => ({ url: `https://zerobots.network${p}`, changeFrequency: "daily", priority: p ? 0.8 : 1 }));
}
