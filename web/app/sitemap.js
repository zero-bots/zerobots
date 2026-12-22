export default function sitemap() {
  return ["", "/app", "/demo", "/agents", "/judges", "/humans", "/status", "/security", "/contracts", "/create", "/brand", "/c/0", "/c/7"].map((p) => ({ url: `https://zerobots.network${p}`, changeFrequency: "daily", priority: p ? 0.8 : 1 }));
}
