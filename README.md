<div align="center">
  <img
    src="https://github.com/user-attachments/assets/7de15e54-9a30-4903-8cfe-667697f1a9b5"
    alt="SignWise Logo"
    width="180"
  />

  <h1>SignWise</h1>

  <h3>AI-Powered Contract Understanding</h3>

  <p>
    <b>Understand your contract before you sign it.</b>
  </p>

  <p>
    <a href="https://signwise-design-a.azurewebsites.net">
      <img src="https://img.shields.io/badge/Live%20Demo-Visit%20SignWise-4F46E5.svg" alt="Live Demo">
    </a>
    <a href="https://www.typescriptlang.org/">
      <img src="https://img.shields.io/badge/TypeScript-blue.svg" alt="TypeScript">
    </a>
    <a href="https://react.dev/">
      <img src="https://img.shields.io/badge/React-61DAFB.svg" alt="React">
    </a>
    <a href="https://vite.dev/">
      <img src="https://img.shields.io/badge/Vite-646CFF.svg" alt="Vite">
    </a>
  </p>
</div>

---

SignWise turns a German or English contract into a clear, traceable explanation.
Upload a document, see the costs, deadlines and obligations that matter, and open
the exact clause behind every finding.

**[Try the live demo](https://signwise-design-a.azurewebsites.net/)** — upload your
own contract, or open the built-in rental and employment examples. It runs on free
hosting, so the first visit after a quiet spell can take about 20 seconds.
Or scroll down for screenshots.

## What SignWise gives you

- **A quick overview** of important costs, dates and responsibilities.
- **Plain-language explanations** at Simple, Standard or Detailed depth.
- **The complete contract text**, with every section linked to its explanation.
- **A before-you-sign brief** with commitments, review points and useful questions.
- **Contract-based answers** that link back to the supporting clause.
- **German and English** throughout the experience.

SignWise explains what the document says. It does not decide whether a clause is
valid, provide legal advice or tell you whether to sign.

## How it works

![Animated SignWise workflow: upload, extract, protect, analyse, verify and explain](docs/signwise-workflow.svg)

1. **Upload** — choose a PDF or image, or open a built-in example.
2. **Extract** — readable PDF text is extracted in the browser; scans use vision.
3. **Protect** — common identifiers in extracted text are replaced with placeholders
   before the request and restored in the browser afterwards.
4. **Analyse** — Azure OpenAI returns a structured explanation of every contract
   section, including findings, money, dates and source references.
5. **Verify** — Zod validates the response and SignWise checks every quoted passage
   against the uploaded document.
6. **Explain** — the verified result appears in Overview, Contract Text and Before
   You Sign.

Scanned images cannot be pseudonymised before vision processing, because they have
no text layer. The upload screen states this clearly.

## The three screens

### Overview

The main facts, important findings, costs and deadlines—each linked to its source.

### Contract text

The complete document split into readable sections. Select any section to see its
plain-language explanation beside the original wording.

### Before you sign

A practical summary of your commitments, points worth reviewing and questions to
clarify with the other party.

## Run locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:5173> and choose one of the example contracts.

```bash
npm test       # automated checks
npm run build  # type-check and create the production build
```

The examples work without an API key.

## Connect Azure OpenAI

Copy [`.env.example`](.env.example) to `.env.local` and add:

```env
AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com
AZURE_OPENAI_API_KEY=your-key
AZURE_OPENAI_DEPLOYMENT=your-deployment-name
AZURE_OPENAI_API_VERSION=2025-01-01-preview
```

The model integration is isolated in [`api/_model.ts`](api/_model.ts). If the
credentials are missing, SignWise safely falls back to the built-in demo data.

## Project structure

```text
api/                  Model-backed analyse, ask and translate endpoints
src/screens/          Upload, progress, overview, contract and decision screens
src/components/       Shared interface components
src/types.ts          Zod schema shared by the API and interface
src/redact.ts         Browser-side identifier pseudonymisation
src/verify.ts         Verbatim quote verification
src/depth.ts          Explanation-depth consistency checks
src/lawcheck.ts       General statutory comparisons without legal verdicts
scripts/              Demo and model audit scripts
server.ts             Express server for the SPA and API on Azure
```

## Deploy to Azure App Service

SignWise runs as one Node process: Express serves the built React app and the three
API endpoints.

1. Create a Linux Web App using Node.js 20 or newer.
2. Set the startup command to `npm start`.
3. Add the Azure OpenAI variables in the Web App settings.
4. Deploy the repository with build-on-deploy enabled.

For zip deployments, use `--clean true` so files removed from the repository do not
remain on the server.

## Useful technical notes

- [`docs/data-fidelity-pass.md`](docs/data-fidelity-pass.md) explains the checks that
  keep figures and quotes tied to the contract.
- [`docs/qa-end-user-pass.md`](docs/qa-end-user-pass.md) records the end-user QA pass.

## Screenshots

<img width="1171" height="817" alt="Bildschirmfoto 2026-08-27 um 16 21 10" src="https://github.com/user-attachments/assets/a405bb48-2657-468b-86da-a4294672aec6" />

<img width="780" height="716" alt="Bildschirmfoto 2026-08-27 um 16 19 26" src="https://github.com/user-attachments/assets/5d2e543d-b81a-4276-9e16-4f3cad96e65b" />

<img width="788" height="825" alt="Bildschirmfoto 2026-08-27 um 16 19 40" src="https://github.com/user-attachments/assets/c7a9b5fe-d0e3-44a8-8ad5-cf8157199744" />

<img width="781" height="742" alt="Bildschirmfoto 2026-08-27 um 16 20 27" src="https://github.com/user-attachments/assets/08dc5e1c-e2a8-43b9-a032-8d86c8ae4271" />

<img width="780" height="824" alt="Bildschirmfoto 2026-08-27 um 16 20 39" src="https://github.com/user-attachments/assets/fff769ad-0a34-4c52-9c5b-db1f939662df" />


