require("dotenv").config();
const express = require("express");
const path = require("path");
const { runWorkflow } = require("./engine/workflowRunner");

const app = express();
app.use(express.json());

const frontendDir = path.join(__dirname, "frontend");
app.use(express.static(frontendDir));

function buildTemplate() {
  return {
    templateId: "test-001",
    workflow: {
      steps: [
        { stepId: "s0", label: "Product analysis", type: "vision_analysis", inputs: { imageUrl: "{{userUpload}}" } },
        {
          stepId: "s1",
          label: "Hero shot",
          type: "image_generation",
          provider: "mock",
          executionType: "single",
          inputs: { ref: "{{userUpload}}" },
          prompt:
            "{{productDescription}} on {{surfaceRecommendation}}, {{styleKeywords}}, studio lighting, f/2.8, {{userInputs.aspectRatio}} format",
          outputKey: "heroShot",
        },
        {
          stepId: "s2",
          label: "Lifestyle shots",
          type: "image_generation",
          provider: "mock",
          executionType: "parallel",
          parallelCount: 2,
          inputs: { ref: "{{userUpload}}" },
          prompt:
            "{{userInputs.modelGender}} {{userInputs.modelEthnicity}} model holding {{productDescription}}, {{dominantColor}} tones, editorial",
          outputKey: "lifestyleShots",
        },
        {
          stepId: "s3",
          label: "Product video",
          type: "image_to_video",
          provider: "mock",
          executionType: "single",
          inputs: { src: "{{steps.s1.heroShot}}" },
          prompt: "Cinematic slow pan of {{productDescription}}",
          duration: 5,
          outputKey: "productVideo",
        },
      ],
      executionOrder: [["s0"], ["s1"], ["s2", "s3"]],
      outputSchema: [
        { key: "s1.heroShot", type: "image", label: "Hero Shot" },
        { key: "s2.lifestyleShots", type: "image[]", label: "Lifestyle Shots" },
        { key: "s3.productVideo", type: "video", label: "Product Video" },
      ],
    },
  };
}

function buildJob(input) {
  return {
    jobId: `job-${Date.now()}`,
    userId: "user-123",
    templateId: "test-001",
    status: "queued",
    currentTier: 0,
    totalTiers: 3,
    inputFiles: [input.imageUrl],
    userInputs: {
      aspectRatio: input.aspectRatio || "9:16",
      modelGender: input.modelGender || "Female",
      modelEthnicity: input.modelEthnicity || "South Asian",
    },
    stepOutputs: {},
    productAnalysis: null,
    finalOutputs: [],
    createdAt: new Date().toISOString(),
    errorMessage: null,
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/run", async (req, res) => {
  try {
    const { imageUrl, aspectRatio, modelGender, modelEthnicity } = req.body || {};
    if (!imageUrl || typeof imageUrl !== "string") {
      return res.status(400).json({ error: "imageUrl is required" });
    }

    const template = buildTemplate();
    const job = buildJob({ imageUrl, aspectRatio, modelGender, modelEthnicity });
    const result = await runWorkflow(job, template);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use((_req, res) => {
  res.sendFile(path.join(frontendDir, "index.html"));
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

module.exports = app;
