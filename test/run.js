const { runWorkflow } = require("../engine/workflowRunner");

const template = {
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

const job = {
  jobId: "job-001",
  userId: "user-123",
  templateId: "test-001",
  status: "queued",
  currentTier: 0,
  totalTiers: 3,
  inputFiles: ["https://images.unsplash.com/photo-1541643600914-78b084683702?w=800"],
  userInputs: { aspectRatio: "9:16", modelGender: "Female", modelEthnicity: "South Asian" },
  stepOutputs: {},
  productAnalysis: null,
  finalOutputs: [],
  createdAt: new Date().toISOString(),
  errorMessage: null,
};

async function main() {
  console.log("[run] starting workflow test");
  const result = await runWorkflow(job, template);
  console.log("\n[run] final job result");
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error("[run] fatal error", err);
  process.exit(1);
});
