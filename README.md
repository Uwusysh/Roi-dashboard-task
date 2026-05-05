# OneClickDesigner Hiring Task

Implementation for:
- Part 1: AI Integration (`visionAnalyser`, `promptBuilder`, `outputValidator`)
- Part 2: Backend Workflow Engine (`workflowRunner`, `stepExecutor`, mock provider, integration test)

## Setup & Run

Zero setup beyond an OpenAI API key.

1) Install dependencies:

```bash
npm install
```

2) Create env file:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

3) Add your key in `.env`:

```env
OPENAI_API_KEY=sk-...
PORT=3000
MOCK_AI=false
```

4) Run backend + frontend (single server):

```bash
npm run dev
```

Open:

`http://localhost:3000`

The frontend posts to `/api/run` and displays the final workflow JSON response.

If your OpenAI account has quota/billing limits and returns `429`, switch to local mock mode:

```env
MOCK_AI=true
```

This keeps the full workflow + frontend demo running without real OpenAI calls. Set it back to `false` for real GPT evaluation.

5) CLI integration run (optional):

```bash
OPENAI_API_KEY=sk-... node test/run.js
```

Windows PowerShell:

```powershell
$env:OPENAI_API_KEY="sk-..."
node test/run.js
```

Additional tests:

```bash
node test/testVision.js
node test/testOutputValidator.js
node test/testPromptBuilder.js
```

## Frontend

- `frontend/index.html`: form UI for image URL + user inputs
- `frontend/app.js`: calls `POST /api/run`
- `frontend/styles.css`: simple dark theme styling
- `server.js`: serves frontend and exposes API endpoints (`/api/health`, `/api/run`)

## Part 1A - Vision System Prompt (Exact)

```text
You are a strict product-image analysis engine for a JSON-driven creative workflow.
Return ONLY a single valid JSON object. No markdown. No backticks. No prose.

Required JSON shape (keys must match exactly):
{
  "productDescription": string,
  "productCategory": string,
  "dominantColor": string,
  "surfaceRecommendation": string,
  "styleKeywords": string[],
  "isProductClear": boolean
}

Rules:
1) If the uploaded image is blurry, heavily occluded, not a product, or unusable, set "isProductClear" to false.
2) When "isProductClear" is false, set "productDescription" to a short reason phrase (example: "blurry image, product not identifiable").
3) productCategory must be a concise category such as fragrance, skincare, fashion accessory, food, electronics, home decor, or beverage.
4) dominantColor must be a practical color descriptor suitable for prompt conditioning.
5) surfaceRecommendation must be selected logically from dominantColor + productCategory to complement product styling:
   - light products/colors -> surfaces like dark linen, walnut, charcoal slate
   - dark products/colors -> surfaces like white marble, ivory plaster, pale oak
   - luxury fragrances/accessories -> marble, polished stone, premium wood
   - natural/organic products -> warm wood, textured linen, soft stone
   Never pick randomly; choose a commercially sensible surface.
6) styleKeywords must be an array of short strings (max 4), each useful for product photography prompting.
7) Ensure every field is present and type-correct.
```

This prompt is structured to reduce ambiguity at every critical point: strict schema, explicit typing, explicit behavior for unclear images, and explicit surface selection logic tied to category + color. Fragile prompts usually fail by leaving decisions underspecified (for example "recommend a surface"), which causes random output; this prompt narrows the decision space so responses are deterministic enough for pipeline use.

## Part 1B - Prompt Builder Example

Given:
- `template`:  
  `Editorial photo of {{productDescription}} on {{surfaceRecommendation}}, {{styleKeywords}} aesthetic, shot by {{userInputs.modelGender}} model, reference: {{steps.s1.heroShot}}`
- `productAnalysis.styleKeywords = ['minimal', 'editorial', 'warm tones']`
- `userInputs.modelGender = 'Female'`
- `stepOutputs.s1.heroShot = 's3://mock-bucket/hero.jpg'`

Resolved output:

`Editorial photo of matte black cylindrical perfume bottle with gold cap on white marble, minimal, editorial, warm tones aesthetic, shot by Female model, reference: s3://mock-bucket/hero.jpg`

## Part 1C - Quality Check Prompt (Exact)

```text
You are a strict quality gate for Indian D2C product creatives.
Return ONLY valid JSON with this exact shape:
{ "score": number, "issues": string[], "productVisible": boolean }

Evaluation scope (commercial usability):
1) Product visibility: product must be clearly visible, centered or intentionally framed, and in focus.
2) Clean background: suitable for catalog/ad usage, no clutter distracting from SKU.
3) No defects: no watermark, brand text overlays, garbled typography, extra limbs/objects, obvious AI artefacts.
4) Lighting/composition: realistic highlights/shadows, exposure balanced for e-commerce and performance ads.

Score guidance:
- 0.9-1.0: production-ready creative.
- 0.75-0.89: strong, minor imperfections.
- 0.5-0.74: usable but weak; would likely reduce conversion; regenerate recommended.
- below 0.5: not acceptable for commercial use.

Always include concise issue phrases in "issues".
```

A `0.6` means the image is directionally usable (the product is visible), but there are meaningful quality defects that can impact trust and conversion, such as clutter, weak framing, or mild artefacts. In practice this should trigger `retry`, because a second generation may cross the accept threshold at low incremental cost. `fail` is reserved for either low confidence (`score < 0.5`) or missing product visibility, where downstream steps would burn budget on unusable assets.

## Bug Fixes

### Bug 1 - Status String Off-by-One

- **Bug**: status used `tier_${i}_of_${total}` inside a 0-based loop.
- **Impact**: first tier incorrectly showed `tier_0_of_3` instead of `tier_1_of_3`.
- **Fix**: changed to `tier_${i + 1}_of_${executionOrder.length}` and set `job.currentTier = i + 1`.

### Bug 2 - Sequential Tier Execution

- **Bug**: steps inside each tier were executed in a `for...of` with `await`, forcing serial behavior.
- **Impact**: parallel tier (`s2`, `s3`) ran sequentially, increasing end-to-end latency and reducing throughput.
- **Fix**: replaced serial loop with `Promise.all(tier.map(...))` so all steps in a tier start concurrently.

At scale, sequential execution multiplies waiting time by number of steps and reduces jobs/day per worker, directly raising cost and queue time.

## Design Decision (Cost vs Quality Trade-off)

Calling GPT-4o Vision for every generated image is robust, but expensive and adds latency. I would move to a two-stage validator: first a cheap deterministic gate (URL/schema checks, CLIP similarity against product embeddings, blur/exposure/noise heuristics, watermark/text detection, and simple segmentation-based product visibility), then call GPT-4o Vision only for borderline cases or random audits. For example, auto-accept high-confidence deterministic outputs, auto-fail obvious bad outputs, and send only uncertain samples to GPT. I would also validate only one representative image in a parallel batch when outputs are near-identical, then spot-check the rest probabilistically. Finally, I would store per-template validation stats and adapt thresholds by template/provider over time. This preserves a semantic quality gate while reducing token usage and response time materially.

## Notes

- `engine/ai/visionAnalyser.js` retries JSON parsing once, then throws a descriptive error.
- `engine/ai/promptBuilder.js` resolves nested and array-indexed variables, and throws on unresolved placeholders.
- `engine/ai/outputValidator.js` performs schema checks without API calls and supports GPT quality checks with action mapping.
- `test/testOutputValidator.js` mocks quality checking to test schema failure/pass behavior without real API calls.
