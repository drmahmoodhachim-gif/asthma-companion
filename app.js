const form = document.getElementById("risk-form");
const results = document.getElementById("results");

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function normalizedFrequency(value, cap, invert = false) {
  const normalized = clamp((value / cap) * 100, 0, 100);
  if (invert) return 100 - normalized;
  return normalized;
}

function safeNum(id) {
  return Number(document.getElementById(id).value);
}

function average(values) {
  if (values.length === 0) return 0;
  return values.reduce((acc, item) => acc + item, 0) / values.length;
}

function topContributors(weightMap, limit = 3) {
  return Object.entries(weightMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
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

  const geneIL4R = clamp(safeNum("gene-il4r"), 0, 100);
  const geneORMDL3 = clamp(safeNum("gene-ormdl3"), 0, 100);
  const geneADRB2 = clamp(safeNum("gene-adrb2"), 0, 100);
  const geneRisk = average([geneIL4R, geneORMDL3, geneADRB2]);

  const feno = normalizedFrequency(clamp(safeNum("feno"), 0, 300), 80);
  const ige = normalizedFrequency(clamp(safeNum("ige"), 0, 2000), 700);
  const eos = normalizedFrequency(clamp(safeNum("eos"), 0, 2000), 500);
  const periostin = normalizedFrequency(clamp(safeNum("periostin"), 0, 250), 100);
  const biomarkerRisk = average([feno, ige, eos, periostin]);

  const diagnosis = clamp(safeNum("diagnosis"), 0, 100);
  const endotype = clamp(safeNum("endotype"), 0, 100);
  const doctor = clamp(safeNum("doctor"), 0, 100);
  const symptoms = clamp(safeNum("symptoms"), 0, 100);
  const clinicalRisk = average([diagnosis, endotype, doctor, symptoms]);

  const fev1 = normalizedFrequency(clamp(safeNum("fev1"), 20, 130), 110, true);
  const pefVar = normalizedFrequency(clamp(safeNum("pef-var"), 0, 100), 30);
  const act = normalizedFrequency(clamp(safeNum("act"), 5, 25) - 5, 20, true);
  const bdRev = normalizedFrequency(clamp(safeNum("bd-rev"), 0, 40), 15);
  const routineRisk = average([fev1, pefVar, act, bdRev]);

  const crp = normalizedFrequency(clamp(safeNum("crp"), 0, 100), 12);
  const nlr = normalizedFrequency(clamp(safeNum("nlr"), 0, 30), 6);
  const vitD = normalizedFrequency(clamp(safeNum("vitd"), 0, 100), 50, true);
  const weather = clamp(safeNum("weather"), 0, 100);
  const nightAwake = normalizedFrequency(clamp(safeNum("night-awake"), 0, 7), 7);
  const rescue = normalizedFrequency(clamp(safeNum("rescue"), 0, 50), 14);
  const triggerRisk = average([crp, nlr, vitD, weather, nightAwake, rescue]);

  const score =
    geneRisk * 0.19 +
    biomarkerRisk * 0.23 +
    clinicalRisk * 0.2 +
    routineRisk * 0.2 +
    triggerRisk * 0.18;

  const boundedScore = clamp(Math.round(score), 0, 100);
  const in24h = clamp(Math.round(boundedScore * 0.86), 0, 100);
  const in72h = clamp(Math.round(boundedScore * 1.11), 0, 100);
  const twinStability = clamp(100 - Math.round((in24h + in72h) / 2), 0, 100);
  const band = riskBand(boundedScore);
  const recommendation = buildRecommendation(boundedScore);

  const triggerDrivers = {
    "Inflammatory load": Math.round(average([eos, feno, crp])),
    "Airflow instability": Math.round(average([fev1, pefVar, bdRev])),
    "Environmental pressure": Math.round(average([weather, nightAwake])),
    "Behavioral rescue overuse": Math.round(rescue),
  };

  const protocols = [];
  if (triggerDrivers["Inflammatory load"] >= 60) {
    protocols.push("Activate eosinophilic inflammation protocol and specialist review.");
  }
  if (triggerDrivers["Airflow instability"] >= 55) {
    protocols.push("Start intensified bronchodilator and peak-flow tracking protocol.");
  }
  if (triggerDrivers["Environmental pressure"] >= 50) {
    protocols.push("Trigger weather and allergen mitigation protocol for next 72h.");
  }
  if (safeNum("act") <= 15 || safeNum("night-awake") >= 3) {
    protocols.push("Escalate symptom control protocol and same-day clinician follow-up.");
  }
  if (protocols.length === 0) {
    protocols.push("Maintain baseline management protocol and continue daily monitoring.");
  }

  const topSignals = topContributors({
    "Gene dysregulation": geneRisk,
    "Biomarker burden": biomarkerRisk,
    "Clinical context": clinicalRisk,
    "Routine test burden": routineRisk,
    "Trigger context": triggerRisk,
  });

  const barsMarkup = Object.entries(triggerDrivers)
    .map(
      ([label, value]) => `
      <div class="bar-row">
        <p class="metric-label">${label}: ${value}%</p>
        <div class="bar-track"><span class="bar-fill" style="--pct:${value}%"></span></div>
      </div>`
    )
    .join("");

  const protocolsMarkup = protocols.map((item) => `<li>${item}</li>`).join("");
  const topSignalsMarkup = topSignals
    .map(([name, value]) => `<li>${name}: ${Math.round(value)}%</li>`)
    .join("");

  results.innerHTML = `
    <h2>Prediction Core</h2>
    <p><strong>Composite worsening risk:</strong> ${boundedScore}%</p>
    <span class="pill ${band.className}">${band.label} risk</span>
    <p><strong>Estimated risk in 24h:</strong> ${in24h}%</p>
    <p><strong>Estimated risk in 72h:</strong> ${in72h}%</p>
    <div class="metric-grid">
      <div class="metric">
        <p class="metric-label">Digital twin stability</p>
        <p class="metric-value">${twinStability}%</p>
      </div>
      <div class="metric">
        <p class="metric-label">Protocol state</p>
        <p class="metric-value">${band.label === "High" ? "Activated" : "Watch"}</p>
      </div>
    </div>
    <h3>Trigger Driver Map</h3>
    <div class="bars">${barsMarkup}</div>
    <h3>Protocol Activations</h3>
    <ul class="protocol-list">${protocolsMarkup}</ul>
    <h3>Dominant Twin Signals</h3>
    <ul class="protocol-list">${topSignalsMarkup}</ul>
    <p class="muted">${recommendation}</p>
    <p class="muted">Signals used: genes, biomarkers, diagnosis, endotype, routine spirometry/control tests, blood inflammation, weather and patient behavior.</p>
  `;
});
