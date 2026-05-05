const OpenAI = require("openai");

const VISION_SYSTEM_PROMPT = `You are a strict product-image analysis engine for a JSON-driven creative workflow.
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
7) Ensure every field is present and type-correct.`;

function getClient() {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is missing. Set it in your environment.");
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function isMockAIEnabled() {
  return String(process.env.MOCK_AI || "").toLowerCase() === "true";
}

function getMockAnalysis(imageUrl) {
  return {
    productDescription: "matte black cylindrical perfume bottle with gold cap",
    productCategory: "fragrance",
    dominantColor: "matte black",
    surfaceRecommendation: "white marble",
    styleKeywords: ["minimal", "editorial", "luxury", "clean background"],
    isProductClear: imageUrl.includes("http"),
  };
}

function normalizeAndValidate(payload) {
  const requiredKeys = [
    "productDescription",
    "productCategory",
    "dominantColor",
    "surfaceRecommendation",
    "styleKeywords",
    "isProductClear",
  ];

  for (const key of requiredKeys) {
    if (!(key in payload)) {
      throw new Error(`Missing required key: ${key}`);
    }
  }

  if (!Array.isArray(payload.styleKeywords)) {
    throw new Error("styleKeywords must be an array");
  }
  if (payload.styleKeywords.length > 4) {
    throw new Error("styleKeywords must have at most 4 items");
  }
  if (payload.styleKeywords.some((x) => typeof x !== "string")) {
    throw new Error("styleKeywords must contain strings only");
  }

  const result = {
    productDescription: String(payload.productDescription || "").trim(),
    productCategory: String(payload.productCategory || "").trim(),
    dominantColor: String(payload.dominantColor || "").trim(),
    surfaceRecommendation: String(payload.surfaceRecommendation || "").trim(),
    styleKeywords: payload.styleKeywords.map((x) => x.trim()).filter(Boolean),
    isProductClear: Boolean(payload.isProductClear),
  };

  if (result.styleKeywords.length > 4) {
    throw new Error("styleKeywords must have at most 4 items after normalization");
  }

  return result;
}

async function callVision(imageUrl, client) {
  const completion = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: VISION_SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          { type: "text", text: "Analyze this product image and return the JSON now." },
          { type: "image_url", image_url: { url: imageUrl } },
        ],
      },
    ],
    temperature: 0.2,
  });

  return completion.choices?.[0]?.message?.content || "";
}

async function analyseProduct(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string") {
    throw new Error("analyseProduct requires a non-empty imageUrl string");
  }

  if (isMockAIEnabled()) {
    const mock = normalizeAndValidate(getMockAnalysis(imageUrl));
    if (!mock.isProductClear) {
      throw new Error(`Product image is not usable — ${mock.productDescription}`);
    }
    return mock;
  }

  const client = getClient();
  let lastError = null;

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const raw = await callVision(imageUrl, client);
      const parsed = JSON.parse(raw);
      const validated = normalizeAndValidate(parsed);

      if (!validated.isProductClear) {
        throw new Error(`Product image is not usable — ${validated.productDescription}`);
      }

      return validated;
    } catch (err) {
      lastError = err;
      if (attempt === 2) break;
    }
  }

  throw new Error(`Failed to parse/validate vision response after retry: ${lastError?.message || "Unknown error"}`);
}

module.exports = {
  analyseProduct,
  VISION_SYSTEM_PROMPT,
};
