const OpenAI = require("openai");

const QUALITY_SYSTEM_PROMPT = `You are a strict quality gate for Indian D2C product creatives.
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

Always include concise issue phrases in "issues".`;

function getClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is missing. Set it in your environment.");
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function isMockAIEnabled() {
  return String(process.env.MOCK_AI || "").toLowerCase() === "true";
}

function isAllowedUrl(value) {
  return typeof value === "string" && (value.startsWith("s3://") || value.startsWith("https://"));
}

function schemaValidateOutput(output, stepDef) {
  if (stepDef?.executionType === "parallel") {
    if (!Array.isArray(output)) {
      return { ok: false, reason: "Parallel step output must be an array" };
    }
    if (output.length !== stepDef.parallelCount) {
      return { ok: false, reason: `Parallel step output length must equal ${stepDef.parallelCount}` };
    }
    for (const item of output) {
      if (!isAllowedUrl(item)) {
        return { ok: false, reason: "Parallel output items must be non-empty s3:// or https:// URLs" };
      }
    }
    return { ok: true };
  }

  if (!isAllowedUrl(output)) {
    return { ok: false, reason: "Output must be a non-empty s3:// or https:// URL string" };
  }
  return { ok: true };
}

async function qualityCheckSingleImage(imageUrl, productAnalysis, client) {
  const completion = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: QUALITY_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `Validate this generated image for product: "${productAnalysis.productDescription}"`,
          },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      },
    ],
    temperature: 0.1,
  });

  const raw = completion.choices?.[0]?.message?.content || "";
  const parsed = JSON.parse(raw);

  const score = Number(parsed.score);
  const issues = Array.isArray(parsed.issues) ? parsed.issues.map((x) => String(x)) : [];
  const productVisible = Boolean(parsed.productVisible);

  if (!Number.isFinite(score) || score < 0 || score > 1) {
    throw new Error("Quality check returned invalid score");
  }

  return { score, issues, productVisible };
}

async function validateOutput(output, stepDef, productAnalysis, options = {}) {
  const schema = schemaValidateOutput(output, stepDef);
  if (!schema.ok) {
    return { passed: false, score: 0, issues: [schema.reason], action: "fail" };
  }

  if (isMockAIEnabled() && !options.qualityCheckFn) {
    return {
      passed: true,
      score: 0.82,
      issues: ["mock_mode: skipped GPT quality call"],
      action: "accept",
    };
  }

  const checkFn = options.qualityCheckFn;
  const client = checkFn ? null : getClient();
  const urls = Array.isArray(output) ? output : [output];
  const checks = [];

  for (const url of urls) {
    checks.push(checkFn ? checkFn(url, productAnalysis, stepDef) : qualityCheckSingleImage(url, productAnalysis, client));
  }

  const results = await Promise.all(checks);
  const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
  const productVisible = results.every((r) => r.productVisible);
  const issues = [...new Set(results.flatMap((r) => r.issues || []))];

  let action = "fail";
  if (avgScore >= 0.75 && productVisible) action = "accept";
  else if (avgScore >= 0.5 && productVisible) action = "retry";

  return {
    passed: action === "accept",
    score: Number(avgScore.toFixed(3)),
    issues,
    action,
  };
}

module.exports = {
  validateOutput,
  QUALITY_SYSTEM_PROMPT,
  __private: {
    schemaValidateOutput,
    qualityCheckSingleImage,
  },
};
