// node scripts/origin.test.mjs : public origin behind a proxy
import assert from "node:assert/strict";
import { originOf } from "../lib/origin.js";
const r = (url, hdr = {}) => new Request(url, { headers: hdr });
assert.equal(originOf(r("https://localhost:3000/x", { host: "zerobots.network", "x-forwarded-proto": "https" })), "https://zerobots.network"); // Caddy
assert.equal(originOf(r("http://localhost:3000/x", { host: "localhost:3000", "x-forwarded-host": "zerobots.network" })), "https://zerobots.network");
assert.equal(originOf(r("http://localhost:3311/x", { host: "localhost:3311" })), "http://localhost:3311"); // local run stays http
assert.equal(originOf(r("https://zerobots.network/x", { host: "zerobots.network" })), "https://zerobots.network"); // Vercel/Netlify
assert.equal(originOf(r("http://zerobots.network/x", { host: "zerobots.network", "x-forwarded-proto": "http" })), "https://zerobots.network"); // never http for the public host
console.log("origin tests ok");
