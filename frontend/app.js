const form = document.getElementById("run-form");
const output = document.getElementById("output");
const submitBtn = document.getElementById("submitBtn");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    imageUrl: document.getElementById("imageUrl").value.trim(),
    aspectRatio: document.getElementById("aspectRatio").value.trim(),
    modelGender: document.getElementById("modelGender").value.trim(),
    modelEthnicity: document.getElementById("modelEthnicity").value.trim(),
  };

  submitBtn.disabled = true;
  submitBtn.textContent = "Running...";
  output.textContent = "Running workflow...";

  try {
    const res = await fetch("/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    output.textContent = JSON.stringify(data, null, 2);
  } catch (err) {
    output.textContent = `Request failed: ${err.message}`;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Run Workflow";
  }
});
