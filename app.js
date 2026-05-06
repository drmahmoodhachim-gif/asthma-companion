const form = document.getElementById("risk-form");
const results = document.getElementById("results");

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function normalizedFrequency(value, cap) {
  return clamp((value / cap) * 100, 0, 100);
}

function riskBand(score) {
  if (score < 35) return { label: "Low", className: "risk-low" };
  if (score < 65) return { label: "Moderate", className: "risk-medium" };
  return { label: "High", className: "risk-high" };
}

function buildRecommendation(score) {
  if (score < 35) {
    return "Continue current care plan, monitor daily symptoms, and keep rescue inhaler accessible.";
  }
  if (score < 65) {
    return "Increase monitoring frequency, review trigger control, and consider clinician check-in in 24-48 hours.";
  }
  return "High short-term worsening risk. Contact clinician promptly and follow personalized action plan now.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const omics = clamp(Number(document.getElementById("omics").value), 0, 100);
  const doctor = clamp(Number(document.getElementById("doctor").value), 0, 100);
  const weather = clamp(Number(document.getElementById("weather").value), 0, 100);
  const symptoms = clamp(Number(document.getElementById("symptoms").value), 0, 100);
  const nightAwakeRaw = clamp(
    Number(document.getElementById("night-awake").value),
    0,
    7
  );
  const rescueRaw = clamp(Number(document.getElementById("rescue").value), 0, 50);

  const nightAwake = normalizedFrequency(nightAwakeRaw, 7);
  const rescue = normalizedFrequency(rescueRaw, 14);

  // Weighted prototype model for explainable risk scoring.
  const score =
    omics * 0.26 +
    doctor * 0.16 +
    weather * 0.14 +
    symptoms * 0.24 +
    nightAwake * 0.11 +
    rescue * 0.09;

  const boundedScore = clamp(Math.round(score), 0, 100);
  const in24h = clamp(Math.round(boundedScore * 0.82), 0, 100);
  const in72h = clamp(Math.round(boundedScore * 1.08), 0, 100);
  const band = riskBand(boundedScore);
  const recommendation = buildRecommendation(boundedScore);

  results.innerHTML = `
    <h2>Prediction</h2>
    <p><strong>Composite worsening risk:</strong> ${boundedScore}%</p>
    <span class="pill ${band.className}">${band.label} risk</span>
    <p><strong>Estimated risk in 24h:</strong> ${in24h}%</p>
    <p><strong>Estimated risk in 72h:</strong> ${in72h}%</p>
    <p class="muted">${recommendation}</p>
    <p class="muted">Signals used: omics, clinician concern, weather exposure, symptom burden, night awakenings, rescue inhaler use.</p>
  `;
});
