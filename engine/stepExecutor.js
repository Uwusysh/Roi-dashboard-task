const { analyseProduct } = require("./ai/visionAnalyser");
const { buildPrompt } = require("./ai/promptBuilder");
const { validateOutput } = require("./ai/outputValidator");
const mockProvider = require("./providers/mock");

const providers = {
  mock: mockProvider,
};

async function executeStep(stepDef, job) {
  if (!stepDef) throw new Error("Missing step definition");

  if (stepDef.type === "vision_analysis") {
    const imageUrl = job.inputFiles?.[0];
    const analysis = await analyseProduct(imageUrl);
    return { [stepDef.stepId]: analysis };
  }

  if (stepDef.type === "image_generation") {
    const prompt = buildPrompt(stepDef.prompt, job.productAnalysis, job.userInputs, job.stepOutputs);
    const provider = providers[stepDef.provider];
    if (!provider) {
      throw new Error(`Unknown provider: ${stepDef.provider}`);
    }

    if (stepDef.executionType === "parallel") {
      const outputs = await Promise.all(
        Array.from({ length: stepDef.parallelCount }).map((_, index) =>
          provider.execute({
            type: stepDef.type,
            prompt,
            inputs: stepDef.inputs,
            duration: stepDef.duration,
            index,
          })
        )
      );
      const validation = await validateOutput(outputs, stepDef, job.productAnalysis);
      return { [stepDef.stepId]: { [stepDef.outputKey]: outputs, _validation: validation, _resolvedPrompt: prompt } };
    }

    const output = await provider.execute({
      type: stepDef.type,
      prompt,
      inputs: stepDef.inputs,
      duration: stepDef.duration,
      index: 0,
    });
    const validation = await validateOutput(output, stepDef, job.productAnalysis);
    return { [stepDef.stepId]: { [stepDef.outputKey]: output, _validation: validation, _resolvedPrompt: prompt } };
  }

  if (stepDef.type === "image_to_video") {
    const prompt = buildPrompt(stepDef.prompt, job.productAnalysis, job.userInputs, job.stepOutputs);
    const provider = providers[stepDef.provider];
    if (!provider) {
      throw new Error(`Unknown provider: ${stepDef.provider}`);
    }
    const output = await provider.execute({
      type: stepDef.type,
      prompt,
      inputs: stepDef.inputs,
      duration: stepDef.duration,
      index: 0,
    });
    return { [stepDef.stepId]: { [stepDef.outputKey]: output, _resolvedPrompt: prompt } };
  }

  throw new Error(`Unsupported step type: ${stepDef.type}`);
}

module.exports = { executeStep };
