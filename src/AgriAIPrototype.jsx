import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Sprout, CloudSun, Droplets, Camera, ScanEye, Brain,
  ClipboardList, LayoutDashboard, ChevronRight, ChevronLeft,
  ThermometerSun, Wind, CloudRain, FlaskConical, AlertTriangle,
  CheckCircle2, Upload, Loader2, MapPin, Leaf, Gauge, Bell,
  ArrowRight, RotateCcw
} from "lucide-react";

// ---------- Design tokens ----------
// Display: Fraunces (characterful serif, agronomic field-notebook feel)
// Body: IBM Plex Sans
// Data/mono: IBM Plex Mono (sensor readouts)
const FONT_LINK_ID = "agriai-fonts";

const STEP_META = [
  { key: "field", label: "Field", icon: MapPin },
  { key: "weather", label: "Weather", icon: CloudSun },
  { key: "soil", label: "Soil", icon: FlaskConical },
  { key: "image", label: "Crop Scan", icon: Camera },
  { key: "vision", label: "CV Analysis", icon: ScanEye },
  { key: "diagnosis", label: "Diagnosis", icon: Brain },
  { key: "plan", label: "Recommendations", icon: ClipboardList },
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
];

const CROPS = ["Wheat", "Rice", "Cotton", "Maize", "Groundnut", "Sugarcane"];

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}
function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const v = max;
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s, v };
}

// Real pixel-level analysis of the uploaded photo: classifies each sampled
// pixel as healthy green tissue vs. yellow/brown/necrotic tissue, so the
// result actually reflects what's in the image rather than being simulated.
function analyzeLeafImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 140;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;
        let plantPixels = 0;
        let unhealthyPixels = 0;
        for (let i = 0; i < data.length; i += 4 * 2) {
          const r = data[i], g = data[i + 1], b = data[i + 2];
          const { h, s, v } = rgbToHsv(r, g, b);
          if (s < 0.12 || v < 0.07) continue; // background / glare / shadow — not leaf tissue
          const isGreen = h >= 70 && h <= 170 && s > 0.15;
          const isYellowBrown = (h >= 12 && h < 70) || (s < 0.28 && v < 0.55);
          if (isGreen) {
            plantPixels++;
          } else if (isYellowBrown) {
            plantPixels++;
            unhealthyPixels++;
          }
        }
        const ratio = plantPixels > 25 ? unhealthyPixels / plantPixels : 0.2;
        resolve({ ratio, plantPixels });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

const DISEASES = {
  Wheat: ["Leaf Rust", "Powdery Mildew"],
  Rice: ["Blast Disease", "Bacterial Leaf Blight"],
  Cotton: ["Bollworm Stress", "Leaf Curl Virus"],
  Maize: ["Northern Leaf Blight", "Fall Armyworm Damage"],
  Groundnut: ["Leaf Spot", "Rust"],
  Sugarcane: ["Red Rot", "Smut"],
};

export default function AgriAIPrototype() {
  useEffect(() => {
    if (!document.getElementById(FONT_LINK_ID)) {
      const link = document.createElement("link");
      link.id = FONT_LINK_ID;
      link.rel = "stylesheet";
      link.href =
        "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap";
      document.head.appendChild(link);
    }
  }, []);

  const [stepIndex, setStepIndex] = useState(0);
  const step = STEP_META[stepIndex].key;

  const [crop, setCrop] = useState("Wheat");
  const [location, setLocation] = useState("Coimbatore, Tamil Nadu");

  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weather, setWeather] = useState(null);

  const [soil, setSoil] = useState({ moisture: 38, ph: 6.4, n: 55, p: 40, k: 48 });

  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [imageName, setImageName] = useState("");

  const [cvLoading, setCvLoading] = useState(false);
  const [cvResult, setCvResult] = useState(null);

  const [diagnosis, setDiagnosis] = useState(null);
  const fileInputRef = useRef(null);

  const seedBase = useMemo(() => hashSeed(location + crop), [location, crop]);
  const rng = useMemo(() => seededRandom(seedBase), [seedBase]);

  function goNext() {
    setStepIndex((i) => Math.min(i + 1, STEP_META.length - 1));
  }
  function goBack() {
    setStepIndex((i) => Math.max(i - 1, 0));
  }

  function fetchWeather() {
    setWeatherLoading(true);
    setWeather(null);
    setTimeout(() => {
      const temp = Math.round(24 + rng() * 12);
      const humidity = Math.round(40 + rng() * 45);
      const rainChance = Math.round(rng() * 100);
      const wind = Math.round(4 + rng() * 18);
      const risk = rainChance > 65 ? "Heavy rainfall risk" : humidity > 75 ? "High humidity — fungal risk" : temp > 33 ? "Heat stress risk" : "Stable conditions";
      setWeather({ temp, humidity, rainChance, wind, risk });
      setWeatherLoading(false);
    }, 1100);
  }

  function handleImageUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setImageName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setImageDataUrl(ev.target.result);
    reader.readAsDataURL(file);
    setCvResult(null);
    setDiagnosis(null);
  }

  function useSampleImage() {
    setImageName("sample_leaf_scan.jpg");
    setImageDataUrl(null);
    setCvResult(null);
    setDiagnosis(null);
  }

  async function runVisionAnalysis() {
    setCvLoading(true);
    setCvResult(null);

    // Analyze the actual uploaded photo's pixels for yellow/brown/necrotic
    // tissue. Falls back to a mild default only when no real photo exists
    // (i.e. the "sample scan" placeholder path).
    let leafAffectedRatio = 0.12 + rng() * 0.08;
    let analyzedPixels = 0;
    if (imageDataUrl) {
      try {
        const result = await analyzeLeafImage(imageDataUrl);
        leafAffectedRatio = result.ratio;
        analyzedPixels = result.plantPixels;
      } catch (e) {
        // keep fallback ratio if the image couldn't be decoded
      }
    }

    setTimeout(() => {
      const envFactor =
        (soil.moisture < 30 ? 0.08 : 0) +
        (soil.ph < 5.8 || soil.ph > 7.2 ? 0.05 : 0) +
        (weather && weather.humidity > 75 ? 0.07 : 0) +
        (weather && weather.temp > 33 ? 0.05 : 0);

      const stressScore = Math.min(1, leafAffectedRatio * 0.72 + envFactor + rng() * 0.08);

      let status, confidence;
      if (stressScore > 0.45) {
        status = "diseased";
        confidence = Math.round(78 + rng() * 15);
      } else if (stressScore > 0.22) {
        status = "stressed";
        confidence = Math.round(70 + rng() * 18);
      } else {
        status = "healthy";
        confidence = Math.round(85 + rng() * 12);
      }
      setCvResult({
        status,
        confidence,
        stressScore: Math.round(stressScore * 100),
        leafAffectedPct: Math.round(leafAffectedRatio * 100),
        analyzedPixels,
      });
      setCvLoading(false);
    }, 900);
  }

  function runDiagnosis() {
    if (!cvResult) return;
    const list = DISEASES[crop] || DISEASES.Wheat;
    const pick = list[Math.floor(rng() * list.length)];
    if (cvResult.status === "healthy") {
      setDiagnosis({
        condition: "No disease detected",
        severity: "Low",
        note: "Crop indicators fall within a healthy range for current conditions.",
      });
    } else if (cvResult.status === "stressed") {
      setDiagnosis({
        condition: "Early physiological stress",
        severity: "Moderate",
        note: `Consistent with ${weather ? weather.risk.toLowerCase() : "environmental pressure"} combined with soil moisture at ${soil.moisture}%.`,
      });
    } else {
      setDiagnosis({
        condition: pick,
        severity: "High",
        note: `Visual pattern and environmental indicators align with ${pick.toLowerCase()} onset for ${crop.toLowerCase()}.`,
      });
    }
  }

  const recommendations = useMemo(() => {
    if (!diagnosis) return [];
    const recs = [];
    if (soil.moisture < 32) recs.push({ icon: Droplets, text: "Increase irrigation frequency — soil moisture is below the optimal band for " + crop.toLowerCase() + "." });
    if (soil.moisture > 65) recs.push({ icon: Droplets, text: "Reduce irrigation — excess moisture raises fungal risk." });
    if (soil.ph < 5.8) recs.push({ icon: FlaskConical, text: "Apply agricultural lime to raise soil pH toward the 6.0–7.0 range." });
    if (soil.ph > 7.2) recs.push({ icon: FlaskConical, text: "Apply elemental sulfur to lower soil pH gradually." });
    if (soil.n < 40) recs.push({ icon: Sprout, text: "Nitrogen is low — schedule a top-dress urea application." });
    if (weather && weather.rainChance > 65) recs.push({ icon: CloudRain, text: "Delay any fertilizer application until after expected rainfall." });
    if (diagnosis.severity === "High") recs.push({ icon: AlertTriangle, text: `Apply targeted treatment for ${diagnosis.condition.toLowerCase()} and isolate affected zones from healthy plots.` });
    if (diagnosis.severity === "Moderate") recs.push({ icon: AlertTriangle, text: "Monitor daily for 5 days; re-scan if symptoms progress." });
    if (recs.length === 0) recs.push({ icon: CheckCircle2, text: "Maintain current irrigation and nutrient schedule — conditions are within healthy range." });
    return recs;
  }, [diagnosis, soil, weather, crop]);

  const alerts = useMemo(() => {
    const a = [];
    if (diagnosis && diagnosis.severity === "High") a.push({ level: "critical", text: `${diagnosis.condition} detected in ${crop} — action required within 48h.` });
    if (diagnosis && diagnosis.severity === "Moderate") a.push({ level: "warning", text: "Early stress signs — recommend re-scan in 5 days." });
    if (weather && weather.rainChance > 65) a.push({ level: "warning", text: "Heavy rainfall expected — secure drainage." });
    if (weather && weather.temp > 33) a.push({ level: "warning", text: "High temperature — risk of heat stress." });
    if (a.length === 0) a.push({ level: "ok", text: "No active alerts. Field conditions nominal." });
    return a;
  }, [diagnosis, weather, crop]);

  const canAdvance = {
    field: crop && location.trim().length > 2,
    weather: !!weather,
    soil: true,
    image: !!imageName,
    vision: !!cvResult,
    diagnosis: !!diagnosis,
    plan: true,
    dashboard: false,
  }[step];

  return (
    <div style={{ fontFamily: "'IBM Plex Sans', sans-serif" }} className="w-full min-h-screen" >
      <style>{`
        .agriai-root { background: #F4F6EF; color: #23291F; }
        .display { font-family: 'Fraunces', serif; }
        .mono { font-family: 'IBM Plex Mono', monospace; }
        .step-active { background: #23291F; color: #F4F6EF; }
        .card { background: #FFFFFF; border: 1px solid #DEE3D3; }
        .accent-btn { background: #3E6B3A; color: #FFFFFF; }
        .accent-btn:hover { background: #325A2F; }
        .accent-btn:disabled { background: #B9C4AC; cursor: not-allowed; }
        input[type=range] { accent-color: #3E6B3A; }
        .field-input { border: 1px solid #C8D0BB; background: #FBFCF8; }
        .field-input:focus { outline: 2px solid #3E6B3A; outline-offset: 1px; }
        .glow-ring { box-shadow: 0 0 0 3px rgba(62,107,58,0.12); }
      `}</style>

      <div className="agriai-root">
        <div className="max-w-5xl mx-auto px-6 py-10">
          {/* Header */}
          <header className="flex items-start justify-between mb-8 flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div style={{ background: "#3E6B3A" }} className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0">
                <Sprout size={22} color="#F4F6EF" />
              </div>
              <div>
                <div className="display text-2xl font-semibold leading-tight">AgriAI Field Console</div>
                <div className="text-sm" style={{ color: "#5B6552" }}>Integrated Environmental Intelligence &amp; Precision Agriculture — MVP Prototype</div>
              </div>
            </div>
            <button
              onClick={() => { setStepIndex(0); setWeather(null); setImageDataUrl(null); setImageName(""); setCvResult(null); setDiagnosis(null); }}
              className="text-sm flex items-center gap-1.5 px-3 py-2 rounded-md border"
              style={{ borderColor: "#C8D0BB", color: "#5B6552" }}
            >
              <RotateCcw size={14} /> Restart walkthrough
            </button>
          </header>

          {/* Stepper */}
          <div className="flex items-center gap-1 mb-8 overflow-x-auto pb-2">
            {STEP_META.map((s, i) => {
              const Icon = s.icon;
              const isActive = i === stepIndex;
              const isDone = i < stepIndex;
              return (
                <React.Fragment key={s.key}>
                  <button
                    onClick={() => i <= stepIndex && setStepIndex(i)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${isActive ? "step-active" : ""}`}
                    style={!isActive ? { background: isDone ? "#E3E9D8" : "#EDEFE6", color: isDone ? "#3E6B3A" : "#8A9280" } : {}}
                  >
                    <Icon size={13} /> {i + 1}. {s.label}
                  </button>
                  {i < STEP_META.length - 1 && <div className="w-3 h-px flex-shrink-0" style={{ background: "#C8D0BB" }} />}
                </React.Fragment>
              );
            })}
          </div>

          {/* Content card */}
          <div className="card rounded-2xl p-7 md:p-9 min-h-[420px]">
            {step === "field" && (
              <StepField crop={crop} setCrop={setCrop} location={location} setLocation={setLocation} />
            )}
            {step === "weather" && (
              <StepWeather weather={weather} loading={weatherLoading} onFetch={fetchWeather} location={location} />
            )}
            {step === "soil" && <StepSoil soil={soil} setSoil={setSoil} />}
            {step === "image" && (
              <StepImage
                imageDataUrl={imageDataUrl}
                imageName={imageName}
                onUpload={handleImageUpload}
                onSample={useSampleImage}
                fileInputRef={fileInputRef}
                crop={crop}
              />
            )}
            {step === "vision" && (
              <StepVision imageDataUrl={imageDataUrl} imageName={imageName} cvLoading={cvLoading} cvResult={cvResult} onRun={runVisionAnalysis} />
            )}
            {step === "diagnosis" && (
              <StepDiagnosis cvResult={cvResult} diagnosis={diagnosis} onDiagnose={runDiagnosis} crop={crop} />
            )}
            {step === "plan" && <StepPlan recommendations={recommendations} diagnosis={diagnosis} />}
            {step === "dashboard" && (
              <StepDashboard crop={crop} location={location} weather={weather} soil={soil} cvResult={cvResult} diagnosis={diagnosis} recommendations={recommendations} alerts={alerts} />
            )}
          </div>

          {/* Nav */}
          {step !== "dashboard" && (
            <div className="flex items-center justify-between mt-6">
              <button
                onClick={goBack}
                disabled={stepIndex === 0}
                className="flex items-center gap-1.5 text-sm px-4 py-2.5 rounded-lg disabled:opacity-0"
                style={{ color: "#5B6552" }}
              >
                <ChevronLeft size={16} /> Back
              </button>
              <button
                onClick={goNext}
                disabled={!canAdvance}
                className="accent-btn flex items-center gap-1.5 text-sm font-medium px-5 py-2.5 rounded-lg"
              >
                {step === "plan" ? "View Dashboard" : "Continue"} <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Step components ----------

function SectionLabel({ eyebrow, title, sub }) {
  return (
    <div className="mb-6">
      <div className="text-xs font-medium tracking-wide uppercase mb-1.5" style={{ color: "#3E6B3A" }}>{eyebrow}</div>
      <h2 className="display text-2xl font-semibold mb-1.5" style={{ color: "#23291F" }}>{title}</h2>
      {sub && <p className="text-sm" style={{ color: "#5B6552" }}>{sub}</p>}
    </div>
  );
}

function StepField({ crop, setCrop, location, setLocation }) {
  return (
    <div>
      <SectionLabel eyebrow="Step 1 of 8" title="Tell us about your field" sub="Enter the crop you're growing and your farm's location to begin the assessment." />
      <div className="grid sm:grid-cols-2 gap-5">
        <label className="block">
          <span className="text-sm font-medium block mb-1.5">Crop</span>
          <select value={crop} onChange={(e) => setCrop(e.target.value)} className="field-input w-full rounded-lg px-3 py-2.5 text-sm">
            {CROPS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-medium block mb-1.5">Farm location</span>
          <div className="relative">
            <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#8A9280" }} />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Village, District, State"
              className="field-input w-full rounded-lg pl-9 pr-3 py-2.5 text-sm"
            />
          </div>
        </label>
      </div>
      <div className="mt-6 flex items-center gap-2 text-xs px-3 py-2.5 rounded-lg" style={{ background: "#EDEFE6", color: "#5B6552" }}>
        <Leaf size={13} /> Weather, soil, and disease models will be tuned to {crop.toLowerCase()} once you continue.
      </div>
    </div>
  );
}

function StepWeather({ weather, loading, onFetch, location }) {
  return (
    <div>
      <SectionLabel eyebrow="Step 2 of 8" title="Fetch weather & environmental data" sub={`Pulling live environmental readings for ${location}.`} />
      {!weather && !loading && (
        <button onClick={onFetch} className="accent-btn flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-lg">
          <CloudSun size={16} /> Fetch weather data
        </button>
      )}
      {loading && (
        <div className="flex items-center gap-2 text-sm" style={{ color: "#5B6552" }}>
          <Loader2 size={16} className="animate-spin" /> Querying weather API for {location}…
        </div>
      )}
      {weather && (
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
            <Metric icon={ThermometerSun} label="Temperature" value={`${weather.temp}°C`} />
            <Metric icon={Droplets} label="Humidity" value={`${weather.humidity}%`} />
            <Metric icon={CloudRain} label="Rain chance" value={`${weather.rainChance}%`} />
            <Metric icon={Wind} label="Wind" value={`${weather.wind} km/h`} />
          </div>
          <div className="flex items-center gap-2 text-sm px-3.5 py-3 rounded-lg" style={{ background: "#F1E8D2", color: "#6B5324" }}>
            <AlertTriangle size={15} /> {weather.risk}
          </div>
          <button onClick={onFetch} className="text-xs mt-4 flex items-center gap-1" style={{ color: "#3E6B3A" }}>
            <RotateCcw size={12} /> Re-fetch
          </button>
        </div>
      )}
    </div>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl px-4 py-3.5" style={{ background: "#F4F6EF", border: "1px solid #E3E9D8" }}>
      <Icon size={16} style={{ color: "#3E6B3A" }} className="mb-2" />
      <div className="mono text-lg font-medium leading-none">{value}</div>
      <div className="text-xs mt-1" style={{ color: "#8A9280" }}>{label}</div>
    </div>
  );
}

function StepSoil({ soil, setSoil }) {
  const update = (key) => (e) => setSoil((s) => ({ ...s, [key]: Number(e.target.value) }));
  return (
    <div>
      <SectionLabel eyebrow="Step 3 of 8" title="Enter soil parameters" sub="Drag each reading to match your sensor output or lab test, then continue." />
      <div className="space-y-5">
        <Slider label="Soil moisture" unit="%" value={soil.moisture} min={5} max={90} onChange={update("moisture")} />
        <Slider label="Soil pH" unit="" value={soil.ph} min={4} max={9} step={0.1} onChange={update("ph")} />
        <div className="grid grid-cols-3 gap-4">
          <Slider label="Nitrogen (N)" unit=" kg/ha" value={soil.n} min={0} max={100} onChange={update("n")} compact />
          <Slider label="Phosphorus (P)" unit=" kg/ha" value={soil.p} min={0} max={100} onChange={update("p")} compact />
          <Slider label="Potassium (K)" unit=" kg/ha" value={soil.k} min={0} max={100} onChange={update("k")} compact />
        </div>
      </div>
    </div>
  );
}

function Slider({ label, unit, value, min, max, step = 1, onChange, compact }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className={`font-medium ${compact ? "text-xs" : "text-sm"}`}>{label}</span>
        <span className="mono text-sm" style={{ color: "#3E6B3A" }}>{value}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={onChange} className="w-full" />
    </div>
  );
}

function StepImage({ imageDataUrl, imageName, onUpload, onSample, fileInputRef, crop }) {
  return (
    <div>
      <SectionLabel eyebrow="Step 4 of 8" title="Upload a crop image" sub={`Photograph a ${crop.toLowerCase()} leaf or plant section for AI health scanning.`} />
      <div
        onClick={() => fileInputRef.current && fileInputRef.current.click()}
        className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center py-10 cursor-pointer"
        style={{ borderColor: "#C8D0BB", background: "#FBFCF8" }}
      >
        {imageDataUrl ? (
          <img src={imageDataUrl} alt="Uploaded crop" className="max-h-48 rounded-lg mb-3 object-contain" />
        ) : (
          <Upload size={26} style={{ color: "#8A9280" }} className="mb-3" />
        )}
        <div className="text-sm font-medium">{imageName || "Click to upload a leaf or crop photo"}</div>
        <div className="text-xs mt-1" style={{ color: "#8A9280" }}>JPG or PNG, field-taken photos work best</div>
      </div>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={onUpload} className="hidden" />
      <button onClick={onSample} className="text-xs mt-4" style={{ color: "#3E6B3A" }}>
        No camera on hand? Use a sample scan instead →
      </button>
    </div>
  );
}

function StepVision({ imageDataUrl, imageName, cvLoading, cvResult, onRun }) {
  const statusColor = { healthy: "#3E6B3A", stressed: "#B08A2E", diseased: "#B4472B" };
  return (
    <div>
      <SectionLabel eyebrow="Step 5 of 8" title="Computer vision analysis" sub="The vision model scans leaf texture, color distribution, and lesion patterns." />
      <div className="flex flex-col sm:flex-row gap-6 items-start">
        <div className="rounded-xl overflow-hidden flex-shrink-0" style={{ width: 160, height: 160, background: "#EDEFE6", border: "1px solid #E3E9D8" }}>
          {imageDataUrl ? (
            <img src={imageDataUrl} alt={imageName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Leaf size={32} style={{ color: "#B9C4AC" }} />
            </div>
          )}
        </div>
        <div className="flex-1">
          {!cvResult && !cvLoading && (
            <button onClick={onRun} className="accent-btn flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-lg">
              <ScanEye size={16} /> Run vision analysis
            </button>
          )}
          {cvLoading && (
            <div className="flex items-center gap-2 text-sm" style={{ color: "#5B6552" }}>
              <Loader2 size={16} className="animate-spin" /> Scanning image for lesions, discoloration & texture anomalies…
            </div>
          )}
          {cvResult && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: statusColor[cvResult.status] }} />
                <span className="font-medium capitalize" style={{ color: statusColor[cvResult.status] }}>{cvResult.status}</span>
                <span className="mono text-xs" style={{ color: "#8A9280" }}>{cvResult.confidence}% confidence</span>
              </div>
              <div className="w-full h-2 rounded-full mb-1" style={{ background: "#E3E9D8" }}>
                <div className="h-2 rounded-full" style={{ width: `${cvResult.stressScore}%`, background: statusColor[cvResult.status] }} />
              </div>
              <div className="text-xs" style={{ color: "#8A9280" }}>Stress index: {cvResult.stressScore}/100</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StepDiagnosis({ cvResult, diagnosis, onDiagnose, crop }) {
  const sevColor = { Low: "#3E6B3A", Moderate: "#B08A2E", High: "#B4472B" };
  return (
    <div>
      <SectionLabel eyebrow="Step 6 of 8" title="AI diagnosis" sub={`Cross-referencing vision output with environmental and soil signals for ${crop.toLowerCase()}.`} />
      {!diagnosis && (
        <button onClick={onDiagnose} className="accent-btn flex items-center gap-2 text-sm font-medium px-5 py-2.5 rounded-lg">
          <Brain size={16} /> Generate diagnosis
        </button>
      )}
      {diagnosis && (
        <div className="rounded-xl p-5" style={{ background: "#F4F6EF", border: "1px solid #E3E9D8" }}>
          <div className="flex items-center justify-between mb-2">
            <div className="display text-lg font-semibold">{diagnosis.condition}</div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ background: sevColor[diagnosis.severity] + "1A", color: sevColor[diagnosis.severity] }}>
              {diagnosis.severity} severity
            </span>
          </div>
          <p className="text-sm" style={{ color: "#5B6552" }}>{diagnosis.note}</p>
        </div>
      )}
    </div>
  );
}

function StepPlan({ recommendations, diagnosis }) {
  return (
    <div>
      <SectionLabel eyebrow="Step 7 of 8" title="Smart recommendations" sub="Generated from the fused weather, soil, and vision analysis." />
      <div className="space-y-3">
        {recommendations.map((r, i) => {
          const Icon = r.icon;
          return (
            <div key={i} className="flex items-start gap-3 rounded-lg px-4 py-3" style={{ background: "#F4F6EF", border: "1px solid #E3E9D8" }}>
              <Icon size={16} style={{ color: "#3E6B3A" }} className="mt-0.5 flex-shrink-0" />
              <span className="text-sm">{r.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StepDashboard({ crop, location, weather, soil, cvResult, diagnosis, recommendations, alerts }) {
  const statusColor = { healthy: "#3E6B3A", stressed: "#B08A2E", diseased: "#B4472B" };
  const alertColor = { critical: "#B4472B", warning: "#B08A2E", ok: "#3E6B3A" };
  return (
    <div>
      <SectionLabel eyebrow="Step 8 of 8" title="Farmer dashboard" sub={`${crop} · ${location}`} />

      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl p-4" style={{ background: "#F4F6EF", border: "1px solid #E3E9D8" }}>
          <div className="flex items-center gap-2 text-xs font-medium mb-2" style={{ color: "#8A9280" }}><Gauge size={13} /> CROP HEALTH</div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: cvResult ? statusColor[cvResult.status] : "#8A9280" }} />
            <span className="capitalize font-medium">{cvResult ? cvResult.status : "—"}</span>
          </div>
        </div>
        <div className="rounded-xl p-4" style={{ background: "#F4F6EF", border: "1px solid #E3E9D8" }}>
          <div className="flex items-center gap-2 text-xs font-medium mb-2" style={{ color: "#8A9280" }}><CloudSun size={13} /> WEATHER</div>
          <div className="mono font-medium">{weather ? `${weather.temp}°C · ${weather.humidity}% RH` : "—"}</div>
        </div>
        <div className="rounded-xl p-4" style={{ background: "#F4F6EF", border: "1px solid #E3E9D8" }}>
          <div className="flex items-center gap-2 text-xs font-medium mb-2" style={{ color: "#8A9280" }}><Droplets size={13} /> SOIL MOISTURE</div>
          <div className="mono font-medium">{soil.moisture}%</div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <div className="text-xs font-medium tracking-wide uppercase mb-2.5 flex items-center gap-1.5" style={{ color: "#3E6B3A" }}>
            <Bell size={13} /> Alerts
          </div>
          <div className="space-y-2.5">
            {alerts.map((a, i) => (
              <div key={i} className="flex items-start gap-2.5 rounded-lg px-3.5 py-2.5 text-sm" style={{ background: alertColor[a.level] + "12", color: alertColor[a.level] }}>
                <AlertTriangle size={14} className="mt-0.5 flex-shrink-0" /> {a.text}
              </div>
            ))}
          </div>
          {diagnosis && (
            <div className="mt-4 rounded-lg px-4 py-3" style={{ background: "#FFFFFF", border: "1px solid #E3E9D8" }}>
              <div className="text-xs font-medium mb-1" style={{ color: "#8A9280" }}>DIAGNOSIS</div>
              <div className="font-medium">{diagnosis.condition}</div>
            </div>
          )}
        </div>
        <div>
          <div className="text-xs font-medium tracking-wide uppercase mb-2.5 flex items-center gap-1.5" style={{ color: "#3E6B3A" }}>
            <ClipboardList size={13} /> Action plan
          </div>
          <div className="space-y-2">
            {recommendations.map((r, i) => {
              const Icon = r.icon;
              return (
                <div key={i} className="flex items-start gap-2.5 text-sm">
                  <Icon size={14} style={{ color: "#3E6B3A" }} className="mt-0.5 flex-shrink-0" />
                  <span>{r.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-7 flex items-center gap-2 text-xs px-3.5 py-3 rounded-lg" style={{ background: "#EDEFE6", color: "#5B6552" }}>
        <ArrowRight size={13} /> Build → Validate → Improve → Scale: this MVP demonstrates the full sensor-to-recommendation loop for one field. Production scale adds live IoT feeds, satellite imagery, and multi-farm rollout.
      </div>
    </div>
  );
}
