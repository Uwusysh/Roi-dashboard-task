async function execute({ type, prompt, inputs, duration, index }) {
  await new Promise((r) => setTimeout(r, 200));
  for (let i = 0; i < 3; i += 1) {
    await new Promise((r) => setTimeout(r, 300));
  }
  return `s3://mock-bucket/${type}-${Date.now()}-${index ?? 0}.jpg`;
}

module.exports = { execute };
