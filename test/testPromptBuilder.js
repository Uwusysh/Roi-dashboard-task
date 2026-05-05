const { buildPrompt } = require("../engine/ai/promptBuilder");

const template =
  "Editorial photo of {{productDescription}} on {{surfaceRecommendation}}, {{styleKeywords}} aesthetic, shot by {{userInputs.modelGender}} model, reference: {{steps.s1.heroShot}}";

const productAnalysis = {
  productDescription: "matte black cylindrical perfume bottle with gold cap",
  productCategory: "fragrance",
  dominantColor: "matte black",
  surfaceRecommendation: "white marble",
  styleKeywords: ["minimal", "editorial", "warm tones"],
  isProductClear: true,
};

const userInputs = {
  modelGender: "Female",
};

const stepOutputs = {
  s1: {
    heroShot: "s3://mock-bucket/image.jpg",
  },
};

const resolved = buildPrompt(template, productAnalysis, userInputs, stepOutputs);
console.log("[promptBuilder] resolved prompt:");
console.log(resolved);
