function tokenizePath(pathExpr) {
  return pathExpr
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);
}

function getByPath(root, pathExpr) {
  const tokens = tokenizePath(pathExpr);
  let current = root;

  for (const token of tokens) {
    if (current == null || !(token in current)) {
      return undefined;
    }
    current = current[token];
  }
  return current;
}

function buildPrompt(template, productAnalysis = {}, userInputs = {}, stepOutputs = {}) {
  if (typeof template !== "string") {
    throw new Error("template must be a string");
  }

  const context = {
    productDescription: productAnalysis.productDescription,
    productCategory: productAnalysis.productCategory,
    dominantColor: productAnalysis.dominantColor,
    surfaceRecommendation: productAnalysis.surfaceRecommendation,
    styleKeywords: Array.isArray(productAnalysis.styleKeywords)
      ? productAnalysis.styleKeywords.join(", ")
      : undefined,
    userInputs,
    steps: stepOutputs,
  };

  return template.replace(/\{\{\s*([^}]+)\s*\}\}/g, (_, expr) => {
    const value = getByPath(context, expr.trim());
    if (value === undefined || value === null || value === "") {
      throw new Error(`Unresolved variable: {{${expr.trim()}}}`);
    }
    if (Array.isArray(value)) {
      return value.join(", ");
    }
    return String(value);
  });
}

module.exports = { buildPrompt };
