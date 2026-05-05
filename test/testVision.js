const { analyseProduct } = require("../engine/ai/visionAnalyser");

async function main() {
  const imageUrl = "https://images.unsplash.com/photo-1541643600914-78b084683702?w=800";
  const result = await analyseProduct(imageUrl);
  console.log("[vision] analysis result");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error("[vision] failed", err.message);
  process.exit(1);
});
