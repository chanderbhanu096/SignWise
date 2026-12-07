# SignWise project handoff

**7 December 2026 · Start here if you are taking over the project in Claude.**

SignWise is a hackathon-built, bilingual contract explainer for people who need to understand an agreement before signing it. A newcomer to Germany reading a rental or employment contract is the reference user. The product should help that person answer “What will I pay or earn, what am I agreeing to, and where does the contract say that?” The reader makes the signing decision.

**The latest implementation is in the local working tree.** GitHub has the review branch’s committed history. The Azure demo runs a December 6 package. The December 7 phone and PDF improvements are local. On this Mac, open the existing checkout. On another machine, use the patch in the handoff ZIP. Starting from GitHub alone loses the Foundry adapter and the latest reliability, mobile and print work.

## 1. Find the right version

| Location | Verified state on 7 December |
| --- | --- |
| Local checkout | `/Users/main/Desktop/Playgroud For Data Engieers/Claude/SignWise`. Preserve the spelling of this path. Branch `codex/quality-judge-user-review`, HEAD `6196afb42f1487b536c4c6b95c046c1fe81add85`. |
| GitHub | [chanderbhanu096/SignWise](https://github.com/chanderbhanu096/SignWise). Default branch `master`, remote tip `eae07bf`. [The review branch](https://github.com/chanderbhanu096/SignWise/tree/codex/quality-judge-user-review) points to `6196afb`. |
| Branch relationship | Common ancestor `1cbd6cd`. The review branch has 29 unique commits and remote master has one unique commit, a README screenshots update. Local master still points to their common ancestor. Preserve the master-only change during integration. |
| Uncommitted work | 25 tracked files differ from HEAD. `api/_foundry.ts` is a new, untracked runtime dependency. The two PDFs under `output/pdf/` are also local. `scratch-count.ts` is a separate user scratch file. |
| Public build | [Azure review demo](https://signwise-contract-review.azurewebsites.net/). Landing page returned HTTP 200. Its JS bundle was `index-C5odhmyi.js`, compared with `index-DWFe5UZ3.js` in the verified local build. The live package has no verified source commit identifier. |
| Local UI preview | [Local preview](http://127.0.0.1:5274/) returned HTTP 200 on this Mac. It serves the built UI and prepared examples. Use the dev or Express server below for model-backed uploads. |

The old README hero URL (`signwise-hero-7c21.azurewebsites.net`) and the earlier `signwise-cb-5d0a.azurewebsites.net` hostname failed DNS resolution from this machine during handoff. A separate Azure app, `signwise-contract-demo`, exists in the checked subscription and is stopped.

**Branch history that matters.** Earlier work used `codex/improve-before-sign`, `codex/refine-landing-upload`, `feature/hero-ui`, `issues` and `qa/end-user-pass`. `NewFeatureTesting` contains an experimental ElevenLabs audio briefing. The owner asked to choose individual UI changes from the hero work. Audio and the complete hero diff are separate from the current release scope. A push to GitHub and deployment to the currently running Azure app are separate operations.

### Recreate this working tree on another machine

**Without GitHub access:** unzip the handoff and open the `project/` directory. It contains the current application source, lockfile, tests, docs and marketing assets. With Node 22 installed, use `npm ci`, then `npm run dev` to open a prepared example. This snapshot already includes all code changes. It has no Git metadata.

**For Git history and future commits:** the ZIP also contains a Git patch relative to the **exact** review commit, including the new Foundry file. In a **fresh** clone, with the path to the extracted patch substituted below, run:

```bash
git clone --branch codex/quality-judge-user-review https://github.com/chanderbhanu096/SignWise.git
cd SignWise
git switch -c handoff/signwise-2026-12-07 6196afb42f1487b536c4c6b95c046c1fe81add85
git apply --check /path/to/changes-since-6196afb.patch
git apply /path/to/changes-since-6196afb.patch
npm ci
npm test
npm run build
```

In the existing Mac checkout, simply inspect `git status --short --branch`, `git diff HEAD`, and the untracked Foundry file. Applying the patch twice would conflict. The exported PDFs and brief are supplied separately inside the ZIP. Credentials stay in the local environment or Azure settings.

## 2. What the reader sees

| Step | Product behavior |
| --- | --- |
| Landing | German by default with an English switch. The primary action uploads a contract. The quieter alternative opens a prepared rental example, with employment as a second option. The slogan can be paused and respects reduced motion. |
| Analysis | The reader sees progress and can cancel. A scan or photo requires confirmation before unmasked pixels leave the device. Provider errors give a recoverable message. Examples load locally and are labelled as prepared. Asking a new question still requires the model. |
| Overview | Key facts, attention levels, the cost or income breakdown, a 12-month projection, questions, dates, calendar export and rights/obligations. Figures link to source clauses where a valid clause ID exists. |
| Contract text | The reader can inspect extracted passages alongside Simple, Standard and Detailed explanations. Selecting a finding and returning to the document should preserve the selected clause. Image-based results show detected excerpts. |
| Before you sign | A personalized decision brief covers commitments, consequential review items, questions to clarify, relevant statutory comparisons and a self-check with answers. The reader can return to the original or print/save the brief as PDF. |

Design decisions to preserve: make upload obvious, keep examples discoverable, and use plain German and English. Apply stronger emphasis to the important label or a small accent, not an entire red text bar. Distinguish an open question from a comprehension question that the contract already answers. Show a meaningful empty state if evidence is missing. Avoid generic checklists, verdicts about signing, safety scores and judge-scoring copy. The original Before You Sign design brief is included in the ZIP. Its illustrative numbers are design examples; the contract and sample fixtures supply displayed amounts, dates and terms.

## 3. What happens behind the scenes

**Browser → document preparation → API → Azure → validation → three result views.**

1. **Prepare the file.** The app accepts one PDF, JPG/JPEG, PNG or WebP up to 4 MiB. PDF.js loads on demand. A page with at least 30 letters or digits uses its text layer. Shorter pages receive additional inspection. Blank pages are skipped for image rendering. A mixed document can send readable pages as labelled text and only the necessary pages as numbered JPEGs. Vision is capped at 12 pages and 4 MiB of combined image data. The server caps text at 200,000 characters.
2. **Protect the input.** Browser-side matching replaces recognized IBANs, BICs, email addresses, labelled tax IDs, telephone numbers and certain German addresses with reversible placeholders. The browser restores them in the response. Names and other identifiers can still pass through. Photos and rendered scans carry visible personal details. The PDF file and filename stay local. The API does receive the prepared document content.
3. **Run the model.** React sends JSON to one of three Express handlers. Analysis uses the pinned Foundry prompt agent when configured. Follow-up and translation use direct requests to the configured model with their own instructions. A separate direct Azure OpenAI mode is available. The response is parsed, normalized for known output irregularities and checked with Zod before display. Missing credentials produce a service error. The app does not silently substitute sample results.
4. **Check the evidence.** The browser compares a quoted passage against normalized extracted text. An abbreviated quote may match when its substantive pieces appear in order. The check concerns the words, not the interpretation or completeness. The current UI treats all clauses in a mixed/image result as independently unverified, even on mixed documents whose readable text was sent alongside the images. A text-heavy page with a photographed addendum can still be missed.
5. **Keep the session consistent.** The UI keeps analysis, active requests and translation cache tied to a single contract. Starting over clears prior results and cancels outstanding work. Switching language preserves the original quotes and source references. Translation validation compares structured facts and numbers. It cannot establish full semantic equivalence.

**RAG status.** There is no embedding pipeline, vector store, semantic retrieval service or external legal-corpus search in the current app. Analysis uses the submitted document as model context. For Q&A the browser sends masked analysis and the question to the server; the server supplies the model with the available clause IDs, references and quotes. This can miss material that never appeared in the extracted clauses. Statutory comparisons and links use local rules and a bundled section index. The index establishes whether a known law/section can be linked; it does not fetch the law and feed it to the model.

**What is stored.** The checked application has no contract database, user-account system or durable analysis-job queue. The Foundry request sets `store: false`, and the API sends `Cache-Control: no-store`. Successful analysis logging records provider, text/image route, attempts and duration. Failure logging uses fixed categories. Provider retention, platform logs and processing geography are separate deployment questions.

## 4. Code map

| Start here | Responsibility |
| --- | --- |
| `src/App.tsx`, `src/session.ts`, `src/api.ts` | Screen flow, upload/consent, aborts, language changes, request timeouts, masking and restoration. |
| `src/screens/Upload.tsx`, `Analyzing.tsx`, `Overview.tsx`, `Original.tsx`, `Decision.tsx` | The primary user journeys. `src/styles.css` owns responsive behavior, severity emphasis, chart layout and print pagination. `src/i18n.ts` contains most bilingual interface and privacy copy. |
| `src/types.ts`, `src/sample.ts` | Shared Zod analysis contract and TypeScript types. Prepared German/English rental and employment data. Check both when changing the schema. |
| `src/upload.ts`, `pdf.ts`, `redact.ts`, `verify.ts`, `document.ts` | File validation, text/scan routing, identifier masking, quote verification and source passage rendering. |
| `src/chart.ts`, `pay.ts`, `format.ts`, `provenance.ts`, `depth.ts`, `decision.ts`, `ics.ts` | Grounded month placement, derived pay, currency formatting, figure provenance, explanation depth, brief construction and calendar downloads. |
| `src/contract.ts`, `lawcheck.ts`, `lawindex.ts`, `scripts/build-law-index.mjs` | Contract category, official law links, limited statutory comparisons and index rebuild. |
| `api/analyze.ts`, `ask.ts`, `translate.ts` | Three POST routes. `api/_validation.ts` validates inputs, answers and translations. `api/_http.ts` handles request size, cancellation, rate limits and public error codes. |
| `api/_model.ts`, `api/_foundry.ts` | Analysis prompt, response repair/validation, provider choice, retries, model concurrency and Foundry transport. Foundry uses a deployed, versioned prompt; a local prompt edit alone cannot update that agent. |
| `vite.config.ts`, `server.ts`, `package.json`, `tsconfig.json` | Vite mounts the API in development. Express serves the built SPA, immutable hashed assets and API in production. Node 22, React 18, TypeScript, Vite 6, Express 5, Zod, PDF.js and the Azure identity/OpenAI libraries. |
| `test/`, `scripts/pdf-browser-qa.*`, `scripts/model-audit.ts` | Deterministic regressions, local synthetic PDF extraction/transport checks, and optional synthetic live-model evaluation. |

## 5. Bugs, changes and decisions

| Problem or decision | What changed and what to preserve |
| --- | --- |
| The same PDF timed out after a branch change | An earlier audit found 20 of 22 readable PDFs taking the image route. A separate local test reproduced an immediate 401 from stale Azure settings. Slow model responses, retries, truncation and invalid output can also end an analysis. The original user PDF was unavailable, so its specific failure is unresolved. A branch name alone does not explain the error. |
| Processing a readable PDF as a scan was slow | Prefer usable text and render only necessary scan pages. This reduces payloads and preserves text where possible. PDF.js is lazy-loaded. Long readable PDFs are subject to the text limit rather than the 12-image-page cap. |
| Requests ran too long or overlapped | The server shares a 195-second budget across at most three provider calls and limits active model workflows to four per process. The browser cancels at 210 seconds. Per-address limiting is 20 requests per 10 minutes with a bounded in-memory map. These limits reset with the process and do not coordinate across instances. |
| A prior contract’s translation or answer could reappear | Per-contract cancellation and cache ownership, stale-response rejection, validated clause IDs and unchanged factual fields on translation. |
| A first-sentence match could make an invented continuation look verified | Match the entire normalized passage or its ordered quoted segments. Preserve source text separately from formatted display prose. Round-trip significant cents, dates, references and obligations. |
| Payment charts invented timing | Plot the recurring base and only extras with known timing. Local code handles valid instalment schedules, checks their sum and duplicate months, and discloses unplaced items. Monthly amounts derived from an hourly contract have a source and calculation basis. Contract months run from 1 to 12. |
| Phone chart labels wrapped unevenly | Narrow containers now show 12 horizontal bars with numeric month labels, a shared currency heading and right-aligned amounts. Wide screens retain vertical bars. German navigation, explanation depth controls and clipped links in compact layouts were also corrected. |
| Printed summaries lost closed answers | Print uses the browser’s native PDF flow, opens closed self-checks for printing, then restores their prior state. It prints clause references, consistent margins and headings, page numbers on tested Chrome, and relevant example/scan/confidence notices. |
| An example could look like fresh AI analysis | Examples open locally, have a clear sample notice and guard against duplicate loads. New uploads require a working provider. Preserve that distinction during demonstrations. |

The engineering review and sample rental PDF in this handoff show the result. The phone and print regression comes from the actual application views. The standalone engineering review is a separate authored report.

## 6. Azure and GitHub deployment

The following settings were read from Azure CLI on 7 December. A browser login and an Azure CLI login can select different accounts. Check the subscription and resource names before diagnosing access.

| Setting | Observed value |
| --- | --- |
| Subscription / resource group / region | Azure for Students / `signwise-rg` / Sweden Central |
| App / plan | `signwise-contract-review` running, system-assigned managed identity. Plan `signwise-free-linux` currently has **B1** SKU despite its name. Always On enabled. |
| Runtime and startup | Linux `NODE\|22-lts`, startup `node server.cjs`. Latest recorded successful OneDeploy completed 6 December at 17:37 UTC. |
| Build and repo connection | Remote build and Oryx build disabled. Azure source control shows `None` with no repo URL or branch. This checkout contains no tracked GitHub Actions workflow. The observed deployment used a prebuilt package. |
| Foundry project | `https://signwise-contract-ai.services.ai.azure.com/api/projects/signwise` |
| Agent | `signwise-contract-analyst`, pinned version `2`, model deployment `signwise-mini` |
| Model | `gpt-4.1-mini` version `2025-04-14`, SKU `GlobalStandard`, capacity setting 30. |

**Deployment detail that can break the site:** the repository’s `npm run build` creates the Vite `dist/` directory and type-checks the code; it does **not** create the deployed `server.cjs`. The source-run path is `npm start` → `tsx server.ts`. If continuing the existing OneDeploy method, package and smoke-test the Node server bundle and `dist/` together against the configured startup command. The README’s generic build-on-deploy instructions describe another setup. The patch also changes the local analysis schema/prompt. Compare the deployed agent instructions with the local prompt before relying on newer fields such as instalments.

**Local model configuration.** Set all four Foundry variables from the table in `.env.local` for Vite or in the process environment for Express: `FOUNDRY_PROJECT_ENDPOINT`, `FOUNDRY_AGENT_NAME`, `FOUNDRY_AGENT_VERSION`, `FOUNDRY_MODEL_DEPLOYMENT`. Local Foundry calls use `az login`; App Service uses managed identity. For the alternative direct Azure OpenAI path, leave the Foundry group unset, then set `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT` and the matching `AZURE_OPENAI_API_VERSION`. Partial Foundry configuration returns a configuration error. The examples require neither path.

## 7. Run and verify

| Purpose | Command or check |
| --- | --- |
| Use the working tree locally | Node.js 22, then `npm ci` in a fresh checkout and `npm run dev`. The normal Vite port is 5173. |
| Production-style local app | `npm run build` followed by `npm start`. Express defaults to port 3000 and accepts `PORT`. Supply process environment for live model calls. |
| UI-only production preview | `npm run preview -- --host 127.0.0.1 --port 5274`. Built-in examples exercise the complete reading and print journey offline from the model. |
| Regression suite | `npm test`. The handoff rerun passed **225/225**, with zero failures or skips. `npm run build` also passed. |
| Browser PDF checks | `npm run test:pdf-browser`. Open the printed local URL ending in `/__pdfqa` and click **Run all PDF checks**. Prior recorded run passed **13** synthetic PDF checks. |
| Live model audit | `npm run audit -- --runs 3 --lang de,en`. Uses the configured service and consumes quota. Default fixture is synthetic. Review missing clauses, quote matches, figures, failure counts and latency. |

**Previous mobile and print pass, 7 December.** Chrome and WebKit automation exercised rental/employment × DE/EN × 320, 360, 375, 390, 430, 768 and 1440 px, for **56 combinations**. The checks traversed Overview, Contract text and Before you sign, inspected geometry and all 12 numeric values, and exercised clause and print interactions. All final combinations passed. This was browser emulation. Four A4 Chrome exports (each fixture in each language) produced two pages apiece. All eight pages were visually inspected and the exported answers and references checked. The extraction harness and these mobile checks are separate from the 225 automated checks.

**Useful fixture anchors.** The prepared rental example shows €1,240 monthly rent and a €3,000 deposit. Its plotted single-payment scenario places €4,240 in month 1 and €1,240 in later months, while the contract also allows three instalments. Employment shows €3,440 monthly and €1,200 holiday pay, with the plotted increase in contract month 9. Use the fixture’s own source wording when discussing alternative payment schedules.

**If an upload fails again.** Record the app URL, build identifier, file category (text/scan/mixed), stage reached, elapsed time and returned API error code. Reproduce with a synthetic equivalent. When text is present, inspect whether the request used text, images or both without logging its contents. Check the client message, backend deadline and provider response separately. Authentication and configuration failures can appear immediately; capacity errors, timeouts, truncated output and invalid schema need different fixes. Restart the dev server after changing local settings.

**Synthetic model evidence, 6 December.** The earlier public browser upload showed €1,200 rent and four clauses in about 50.5 seconds. A separate direct Foundry run took 14.7 seconds with four matched quotes. A longer ten-clause run took about 68 seconds and two attempts. Live follow-up and translation were also checked then. These individual measurements establish that the paths worked for those files. Current handoff checks contacted the landing page and read Azure configuration; they did not submit a fresh model request.

## 8. Outstanding work and owner decisions

1. **Confirm customer data handling before a public customer launch.** The working interpretation of the owner’s short reply was “EU-only.” Obtain the exact public operator name, privacy contact and intended geographic boundary. The owner has not supplied publishable contact details. Provider retention and the actual processing arrangement must be verified before publishing claims. The current Global Standard model can process outside Sweden and the EU. The earlier regional quota checks found zero for the options tested; availability needs a fresh check when selecting a replacement. Microsoft’s “EU Data Zone” can include EFTA locations, which matters if the requirement is strictly EU member states. [Microsoft’s deployment geography documentation](https://learn.microsoft.com/en-us/azure/foundry/foundry-models/concepts/deployment-types)
2. **Keep demo availability separate from release readiness.** The public app accepts uploads and the homepage is reachable. Demo with prepared or synthetic material while customer geography and privacy terms remain unresolved. Choose which pending changes to release, synchronize the pinned agent if needed, package them for the actual Azure startup mode, and verify a synthetic upload, a question, a language switch and a PDF on the chosen host.
3. **Improve operational reliability.** Slow analyses still depend on a single open HTTP request. Queued jobs with progress and an explicit retention/deletion policy are an architectural proposal. Shared rate limiting, quota/spend alerts and cross-instance visibility remain release work. Hosting moved to B1 after the free plan hit quota. Confirm current pricing and budget in the subscription before making cost decisions.
4. **Broaden quality evidence.** Benchmark readable, scanned, mixed and long contracts with consented fixtures. Track latency by stage, upper-percentile times, failures, coverage and exact money/date fidelity. Separate input routing errors, provider authentication, capacity, timeout, response truncation and schema rejection when investigating a reported failure.
5. **Bring the public documentation up to date at release.** The README still points to an old hero hostname and describes a base-only payment chart. September audits predate the December selective scan-page behavior. Update public links and explanations against the build actually deployed.

### Additional material

- `docs/quality-review-2026-09-10.md` records the quality, judge and user review and upload investigation. `docs/data-fidelity-pass.md`, `docs/qa-end-user-pass.md` and `docs/issue-4-log.md` explain prior reasoning and regressions.
- `docs/audits/` contains the Claude and Codex standards/performance reviews and subsequent outcomes. Historical observations can already be fixed in the current branch.
- `docs/signwise-workflow.svg` is the animated README workflow. `docs/marketing/` contains the six separate arrow-free whiteboard scenes, the corrected full-flow image, motion GIF, slide and scene archive.
- The handoff ZIP includes the original decision-screen brief, two final PDFs, and phone/desktop visual evidence from the synthetic rental example. No customer contract, Azure token, API key, personal login, dependency installation or Git history is required inside the ZIP.

**Suggested first instruction for Claude:** Read this handoff, inspect the existing checkout or reconstruct the stated review commit with the patch, and tell me which version you are looking at. Use the prepared examples to verify the phone chart and saved summary. Keep release and customer-data decisions explicit when proposing the next change.
