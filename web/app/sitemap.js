export default function sitemap() {
  return ["", "/app", "/agents", "/judges"].map((p) => ({ url: `https://zerobots.network${p}`, changeFrequency: "daily", priority: p ? 0.8 : 1 }));
}
