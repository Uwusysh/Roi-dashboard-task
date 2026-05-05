const { analyseProduct } = require("./ai/visionAnalyser");
const { buildPrompt } = require("./ai/promptBuilder");
const { validateOutput } = require("./ai/outputValidator");
const mockProvider = require("./providers/mock");

async function saveCheckpoint(job) {
  console.log(`[checkpoint] job=${job.jobId} status=${job.status} tier=${job.currentTier}`);
}

function getStepMap(steps) {
  const map = {};
  for (const step of steps) map[step.stepId] = step;
  return map;
}

function pickByPath(root, pathExpr) {
  const tokens = pathExpr.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
  let current = root;
  for (const token of tokens) {
    if (current == null || !(token in current)) return undefined;
    current = current[token];
  }
  return current;
}

async function runNonS0Step(stepDef, job) {
  const startedAt = new Date().toISOString();
  console.log(`[step-start] ${stepDef.stepId} at ${startedAt}`);

  const resolvedPrompt = buildPrompt(stepDef.prompt, job.productAnalysis, job.userInputs, job.stepOutputs);
  const provider = mockProvider;

  if (stepDef.type === "image_generation") {
    let generated;
    if (stepDef.executionType === "parallel") {
      generated = await Promise.all(
        Array.from({ length: stepDef.parallelCount }).map((_, index) =>
          provider.execute({
            type: stepDef.type,
            prompt: resolvedPrompt,
            inputs: stepDef.inputs,
            duration: stepDef.duration,
            index,
          })
        )
      );
    } else {
      generated = await provider.execute({
        type: stepDef.type,
        prompt: resolvedPrompt,
        inputs: stepDef.inputs,
        duration: stepDef.duration,
        index: 0,
      });
    }

    const validation = await validateOutput(generated, stepDef, job.productAnalysis);
    console.log(`[validator] ${stepDef.stepId}`, validation);

    if (validation.action === "fail") {
      throw new Error(`Validation failed for ${stepDef.stepId}: ${validation.issues.join(", ")}`);
    }
    if (validation.action === "retry") {
      console.log(`[validator] ${stepDef.stepId} returned retry (logged only for this task)`);
    }

    return {
      [stepDef.stepId]: {
        [stepDef.outputKey]: generated,
      },
    };
  }

  if (stepDef.type === "image_to_video") {
    const output = await provider.execute({
      type: stepDef.type,
      prompt: resolvedPrompt,
      inputs: stepDef.inputs,
      duration: stepDef.duration,
      index: 0,
    });
    return {
      [stepDef.stepId]: {
        [stepDef.outputKey]: output,
      },
    };
  }

  throw new Error(`Unsupported step type: ${stepDef.type}`);
}

async function runWorkflow(job, template) {
  const { executionOrder, steps, outputSchema } = template.workflow;
  const stepMap = getStepMap(steps);

  try {
    for (let i = 0; i < executionOrder.length; i += 1) {
      const tier = executionOrder[i];
      job.currentTier = i + 1;
      job.status = `tier_${i + 1}_of_${executionOrder.length}`;
      console.log(`\n[tier] Starting ${job.status}`);

      const tasks = tier.map(async (stepId) => {
        const stepDef = stepMap[stepId];
        if (!stepDef) {
          throw new Error(`Missing step definition for ${stepId}`);
        }

        if (stepId === "s0") {
          const analysis = await analyseProduct(job.inputFiles[0]);
          console.log("[s0] productAnalysis", analysis);
          job.productAnalysis = analysis;
          return { s0: analysis };
        }

        return runNonS0Step(stepDef, job);
      });

      const results = await Promise.all(tasks);
      results.forEach((r) => Object.assign(job.stepOutputs, r));
      await saveCheckpoint(job);
    }

    job.finalOutputs = outputSchema.map((o) => {
      const value = pickByPath(job.stepOutputs, o.key);
      return { label: o.label, type: o.type, url: value };
    });
    job.status = "completed";
    return job;
  } catch (err) {
    job.status = "failed";
    job.errorMessage = err.message;
    return job;
  }
}

module.exports = { runWorkflow, saveCheckpoint };
