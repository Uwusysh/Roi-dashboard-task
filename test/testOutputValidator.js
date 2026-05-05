const { validateOutput } = require("../engine/ai/outputValidator");

const stepSingle = { stepId: "s1", executionType: "single" };
const stepParallel = { stepId: "s2", executionType: "parallel", parallelCount: 2 };
const productAnalysis = { productDescription: "matte black cylindrical perfume bottle with gold cap" };

async function mockQualityCheck() {
  return {
    score: 0.82,
    issues: ["minor edge softness"],
    productVisible: true,
  };
}

async function main() {
  console.log("[validator] bad input test (empty string)");
  const bad1 = await validateOutput("", stepSingle, productAnalysis, { qualityCheckFn: mockQualityCheck });
  console.log(bad1);

  console.log("[validator] bad input test (wrong type for parallel)");
  const bad2 = await validateOutput("https://example.com/file.jpg", stepParallel, productAnalysis, {
    qualityCheckFn: mockQualityCheck,
  });
  console.log(bad2);

  console.log("[validator] good input test (single url)");
  const good = await validateOutput("https://example.com/file.jpg", stepSingle, productAnalysis, {
    qualityCheckFn: mockQualityCheck,
  });
  console.log(good);
}

main().catch((err) => {
  console.error("[validator] failed", err.message);
  process.exit(1);
});
