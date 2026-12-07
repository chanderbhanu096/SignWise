// Production server for Azure App Service: serves the built SPA and mounts the same
// api/* handlers used in dev. One process, all the existing code reused.
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import analyze from "./api/analyze";
import ask from "./api/ask";
import translate from "./api/translate";
import { MAX_BODY_BYTES } from "./api/_http";

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, "dist");

// Contracts are read on this page, so it should only ever run its own code, talk to
// its own API and never sit inside someone else's frame. Inline style attributes
// stay allowed because React components set a few of them; nothing else is inline.
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

export function securityHeaders(_req: express.Request, res: express.Response, next: express.NextFunction) {
  res.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  // App Service terminates TLS and only serves HTTPS when "HTTPS Only" is on;
  // the header is ignored on plain-HTTP localhost.
  res.setHeader("Strict-Transport-Security", "max-age=31536000");
  next();
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use("/api", (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.use("/api", express.json({ limit: MAX_BODY_BYTES }));

  app.post("/api/analyze", (req, res) => analyze(req, res));
  app.post("/api/ask", (req, res) => ask(req, res));
  app.post("/api/translate", (req, res) => translate(req, res));
  app.use("/api", (req, res) => {
    const known = ["/analyze", "/ask", "/translate"].includes(req.path);
    if (known) res.setHeader("Allow", "POST");
    res.status(known ? 405 : 404).json({ error: known ? "POST only" : "not_found" });
  });

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const tooLarge = err?.type === "entity.too.large";
    const badJson = err?.type === "entity.parse.failed";
    res.status(tooLarge ? 413 : badJson ? 400 : 500).json({ error: tooLarge ? "too_large" : badJson ? "invalid_json" : "internal_error" });
  });

  // Vite includes a content hash in asset filenames, so repeat visits can
  // reuse the bundles and the PDF worker across deployments.
  app.use("/assets", express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(dist));
  // SPA fallback: any non-api GET returns index.html.
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  createApp().listen(port, () => console.log(`SignWise listening on :${port}`));
}
