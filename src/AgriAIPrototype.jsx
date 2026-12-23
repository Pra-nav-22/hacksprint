import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudRain,
  Droplets,
  ExternalLink,
  Gauge,
  ImagePlus,
  Leaf,
  LoaderCircle,
  LocateFixed,
  MapPin,
  RefreshCw,
  Save,
  Sprout,
  ThermometerSun,
  Trash2,
  Upload,
  Wind,
} from "lucide-react";
import { parseSoilModel } from "./soil-data.js";
import "./AgriAIPrototype.css";

const STORAGE_KEY = "agriai-field-profile-v2";

const DEFAULT_PROFILE = {
  farmName: "",
  village: "Sathyamangalam",
  district: "Erode",
  state: "Tamil Nadu",
  latitude: "11.4986",
  longitude: "77.2456",
  altitude: "",
  altitudeSource: "manual",
  locationSource: "manual",
  area: "",
  waterSource: "",
  soilPh: "",
  nitrogen: "",
  phosphorus: "",
  potassium: "",
};

const CROP_GUIDE = [
  {
    name: "Turmeric",
    water: "steady",
    maxAltitude: 1500,
    zone: "valley",
    climate: "Tropical; 20–35°C general reference; ~1,500 mm annual rainfall reference.",
    bestZone: "Sathyamangalam / Bhavani valley plains (~239–285 m)",
    varieties: "Erode local; BSR varieties noted",
    nutrients: "Blanket: 25:60:108 kg/ha basal + 25:108 N:K top-dress. Fertigation: 150:60:108 kg/ha.",
    note: "Erode is a major turmeric-growing area; reliable moisture and good drainage are important.",
  },
  {
    name: "Banana",
    water: "high",
    maxAltitude: 1200,
    zone: "bhavani",
    climate: "Warm humid / semi-arid reference; 25–30°C crop reference.",
    bestZone: "Bhavani canal and drip-irrigated pockets (~285 m)",
    varieties: "Kathali, Nendran, Red, Robusta",
    nutrients: "150–200 g N, 40–60 g P₂O₅, 200–300 g K₂O per plant; tissue-culture plants: +50% (report reference).",
    note: "Major Erode crop; needs dependable water. The report lists a general altitude range up to 1,200 m.",
  },
  {
    name: "Maize (irrigated)",
    water: "steady",
    maxAltitude: null,
    zone: "valley",
    climate: "Warm-season cereal; report flags heat and root-uptake considerations.",
    bestZone: "ARS Bhavanisagar / Sathyamangalam belt (~239–285 m)",
    varieties: "COHM-6, UMI-1230 noted at ARS",
    nutrients: "Blanket: 135:62.5:50 kg/ha. Drip fertigation: 150:75:75 kg/ha.",
    note: "Eligible with irrigation or drip; check field water availability and local sowing guidance.",
  },
  {
    name: "Groundnut",
    water: "low",
    maxAltitude: null,
    zone: "sathyamangalam",
    climate: "Warm semi-arid reference.",
    bestZone: "Sathyamangalam / Erode red-soil belt (~239–285 m)",
    varieties: "BSR-1 noted at ARS",
    nutrients: "Irrigated: 25:50:75 kg/ha. Rainfed: 10:10:45 kg/ha + gypsum.",
    note: "Report notes suitability for red sandy / loamy soil pockets; avoid assuming a soil match from regional maps alone.",
  },
  {
    name: "Paddy (rice)",
    water: "high",
    maxAltitude: null,
    zone: "bhavani",
    climate: "Temperature reference: minimum 10–12°C, optimum 30–32°C, maximum 36–38°C.",
    bestZone: "Bhavanisagar command / canal-irrigated plains (~285 m)",
    varieties: "ADT-43, ADT-45, Ponni",
    nutrients: "Soil-test and season-specific (Kuruvai, Samba, Navarai); report gives no blanket NPK rate.",
    note: "Eligible in Bhavani command areas; needs dependable irrigation and season-specific planning.",
  },
  {
    name: "Chilli",
    water: "steady",
    maxAltitude: null,
    zone: "sathyamangalam",
    climate: "Plains and hills use different crop schedules.",
    bestZone: "Micro-irrigated garden pockets near Sathyamangalam (~239–285 m)",
    varieties: "Choose a locally recommended variety for the season.",
    nutrients: "30:60:30 kg/ha basal + 30 kg N in splits (report reference).",
    note: "Eligible in garden / micro-irrigated pockets; confirm the local schedule and elevation suitability.",
  },
  {
    name: "Bhendi (okra)",
    water: "steady",
    maxAltitude: null,
    zone: "sathyamangalam",
    climate: "Plains and hills use different crop schedules.",
    bestZone: "Micro-irrigated garden pockets near Sathyamangalam (~239–285 m)",
    varieties: "Choose a locally recommended variety for the season.",
    nutrients: "20:50:30 kg/ha basal + 20 kg N (report reference).",
    note: "Eligible in garden / micro-irrigated pockets; confirm the local schedule and elevation suitability.",
  },
];

const REGIONAL_REFERENCES = {
  sathyamangalam: {
    name: "Sathyamangalam town",
    latitude: "11.4986",
    longitude: "77.2456",
    altitude: "239",
    district: "Erode",
  },
  bhavanisagar: {
    name: "Bhavanisagar reference",
    latitude: "11.4790",
    longitude: "77.1420",
    altitude: "285",
    district: "Erode",
  },
};

const HEALTH_CHECKS = {
  Turmeric: [
    {
      id: "turmeric-leaf-blotch",
      label: "Oval brown leaf spots with yellow halos",
      issue: "Possible leaf blotch",
      category: "Disease",
      action: "Mark affected patches and photograph the leaves for a local extension officer. Keep the plot well drained, avoid moving infected crop debris, and ask about a locally approved treatment after confirmation.",
    },
    {
      id: "turmeric-rhizome-rot",
      label: "Plants yellow and wilt where soil stays wet",
      issue: "Possible rhizome rot / waterlogging stress",
      category: "Disease or soil condition",
      action: "Check drainage and stop water from ponding around affected clumps. Avoid moving soil or rhizomes from the patch; ask an agriculture officer to inspect before replanting.",
    },
    {
      id: "turmeric-general-yellowing",
      label: "General yellowing without clear leaf spots",
      issue: "Possible nutrient, water or root stress",
      category: "Non-specific symptom",
      action: "Check soil moisture and drainage, then use a soil test to guide nutrients. Yellowing alone cannot identify a disease.",
    },
  ],
  Banana: [
    {
      id: "banana-leaf-streaks",
      label: "Leaf streaks or brown patches spreading across leaves",
      issue: "Possible leaf-spot disease (for example, Sigatoka)",
      category: "Disease",
      action: "Remove only heavily affected leaves where practical, keep the mat well spaced and clear fallen infected leaves. Get local confirmation before any plant-protection treatment.",
    },
    {
      id: "banana-wilt",
      label: "Older leaves yellow, plant wilts or pseudostem splits",
      issue: "Possible wilt disease or water stress",
      category: "Disease or soil condition",
      action: "Mark and avoid moving suckers, soil or tools from the affected mat. Check for waterlogging and contact the local KVK / horticulture officer promptly.",
    },
    {
      id: "banana-general-yellowing",
      label: "Leaves look pale without streaks or spreading patches",
      issue: "Possible nutrient or water stress",
      category: "Non-specific symptom",
      action: "Check irrigation uniformity and drainage, and compare with a soil test. Do not increase fertilizer based on leaf colour alone.",
    },
  ],
  "Maize (irrigated)": [
    {
      id: "maize-whorl-damage",
      label: "Ragged holes / windowpanes on young leaves; frass in the whorl",
      issue: "Possible fall armyworm damage",
      category: "Pest",
      action: "Inspect several plants across the field and record how many are affected. Hand-remove larvae where practical, protect beneficial insects, and ask the local agriculture officer about current threshold-based control.",
    },
    {
      id: "maize-leaf-lesions",
      label: "Long grey-brown lesions spreading from older leaves",
      issue: "Possible maize leaf blight",
      category: "Disease",
      action: "Photograph both sides of affected leaves, avoid carrying crop debris between plots and plan residue management / rotation with local extension advice.",
    },
    {
      id: "maize-wilting",
      label: "Plants wilt or yellow without clear feeding holes",
      issue: "Possible heat, water or root stress",
      category: "Non-specific symptom",
      action: "Check soil moisture and drainage at affected and healthy spots. Compare irrigation coverage before changing fertilizer or applying a treatment.",
    },
  ],
  Groundnut: [
    {
      id: "groundnut-leaf-spots",
      label: "Dark leaf spots, often with yellow margins",
      issue: "Possible groundnut leaf spot",
      category: "Disease",
      action: "Check whether spots are increasing across the plot, clear heavily infected crop residue after harvest, and ask local extension staff to confirm before treatment.",
    },
    {
      id: "groundnut-rust",
      label: "Small orange-brown powdery pustules on leaf undersides",
      issue: "Possible groundnut rust",
      category: "Disease",
      action: "Avoid handling plants while wet, mark affected areas and get the diagnosis confirmed locally. Follow a locally approved control recommendation only after confirmation.",
    },
    {
      id: "groundnut-yellowing",
      label: "General yellowing or poor growth without spots / pustules",
      issue: "Possible nutrient, moisture or root stress",
      category: "Non-specific symptom",
      action: "Check field moisture and drainage; use a soil test before changing nutrient inputs. Yellowing alone is not enough to identify a disease.",
    },
  ],
  "Paddy (rice)": [
    {
      id: "paddy-blast",
      label: "Spindle-shaped leaf spots with pale centres and dark edges",
      issue: "Possible rice blast",
      category: "Disease",
      action: "Mark the affected patch, avoid excess nitrogen, and ask the local agriculture officer to confirm the disease and season-appropriate management.",
    },
    {
      id: "paddy-blight",
      label: "Yellowing starts at leaf tips / edges and moves down the leaf",
      issue: "Possible bacterial leaf blight",
      category: "Disease",
      action: "Avoid moving contaminated water or seedlings between plots, keep water management appropriate for the crop stage, and get local confirmation before treatment.",
    },
    {
      id: "paddy-hopper",
      label: "Plants yellow or dry in patches; insects cluster near plant bases",
      issue: "Possible planthopper damage",
      category: "Pest",
      action: "Check plant bases in several parts of the field and preserve natural enemies. Ask extension staff to identify the insect and assess whether intervention is warranted.",
    },
  ],
  Chilli: [
    {
      id: "chilli-leaf-curl",
      label: "Leaves curl / become small; plants are stunted",
      issue: "Possible chilli leaf-curl virus or vector damage",
      category: "Disease or pest",
      action: "Remove severely affected plants where practical, control weeds around the plot and monitor for whiteflies. Ask a local officer to confirm the cause and safe vector management.",
    },
    {
      id: "chilli-wilt",
      label: "Plant wilts suddenly while leaves remain green",
      issue: "Possible bacterial wilt or root-zone problem",
      category: "Disease or soil condition",
      action: "Mark the patch, avoid moving soil and tools from it, check drainage and request a field inspection before replanting.",
    },
    {
      id: "chilli-fruit-lesions",
      label: "Dark, soft or spreading lesions on chilli fruits",
      issue: "Possible fruit rot / anthracnose",
      category: "Disease",
      action: "Remove affected fruits from the plot, avoid overhead watering where possible and seek local confirmation before applying any treatment.",
    },
  ],
  "Bhendi (okra)": [
    {
      id: "bhendi-yellow-vein",
      label: "Veins turn yellow; leaves or pods become distorted",
      issue: "Possible yellow vein mosaic virus",
      category: "Disease or pest",
      action: "Remove severely affected plants early where practical, keep the plot free of weed hosts and monitor for whiteflies. Ask extension staff about locally suitable vector management.",
    },
    {
      id: "bhendi-powdery-mildew",
      label: "White powder-like patches appear on leaf surfaces",
      issue: "Possible powdery mildew",
      category: "Disease",
      action: "Improve airflow between plants, remove badly affected leaves and avoid wetting foliage late in the day. Get local confirmation if the problem spreads.",
    },
    {
      id: "bhendi-general-yellowing",
      label: "General yellowing or poor growth without mosaic symptoms",
      issue: "Possible nutrient or water stress",
      category: "Non-specific symptom",
      action: "Check irrigation and drainage, then use soil-test results to guide nutrients. Do not treat general yellowing as a confirmed infection.",
    },
  ],
};

function readSavedProfile() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return { profile: saved ? { ...DEFAULT_PROFILE, ...JSON.parse(saved) } : DEFAULT_PROFILE, error: "" };
  } catch {
    return { profile: DEFAULT_PROFILE, error: "Saved farm details could not be read from this browser." };
  }
}

function finiteNumber(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function fetchWeather(latitude, longitude, signal) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,soil_moisture_0_to_7cm,weather_code",
    hourly: "precipitation_probability",
    daily: "precipitation_probability_max,precipitation_sum,temperature_2m_max,temperature_2m_min",
    forecast_days: "1",
    timezone: "auto",
  });
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal });
  if (!response.ok) throw new Error(`Weather service returned ${response.status}.`);
  const data = await response.json();
  if (!data.current || !data.daily) throw new Error("Weather service returned incomplete current conditions.");
  const current = data.current;
  return {
    temperature: current.temperature_2m,
    humidity: current.relative_humidity_2m,
    precipitation: current.precipitation,
    wind: current.wind_speed_10m,
    surfaceMoisture: current.soil_moisture_0_to_7cm,
    weatherCode: current.weather_code,
    rainChance: data.daily.precipitation_probability_max?.[0] ?? null,
    rainTotal: data.daily.precipitation_sum?.[0] ?? null,
    high: data.daily.temperature_2m_max?.[0] ?? null,
    low: data.daily.temperature_2m_min?.[0] ?? null,
    time: current.time,
    timezone: data.timezone,
    elevation: data.elevation,
  };
}

async function fetchSoilAt(latitude, longitude, signal) {
  const params = new URLSearchParams();
  params.set("lon", String(longitude));
  params.set("lat", String(latitude));
  ["phh2o", "soc", "nitrogen", "clay", "sand", "silt"].forEach((property) => params.append("property", property));
  params.set("depth", "0-5cm");
  params.set("value", "mean");
  const requestController = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    requestController.abort();
  }, 20000);
  const abortRequest = () => requestController.abort();
  if (signal) {
    if (signal.aborted) abortRequest();
    else signal.addEventListener("abort", abortRequest, { once: true });
  }
  try {
    const response = await fetch(`https://rest.isric.org/soilgrids/v2.0/properties/query?${params}`, { signal: requestController.signal });
    if (!response.ok) throw new Error(`Soil data service returned ${response.status}.`);
    const data = await response.json();
    return parseSoilModel(data.properties, latitude, longitude);
  } catch (error) {
    if (timedOut) throw new Error("Soil data service request timed out.");
    throw error;
  } finally {
    clearTimeout(timeoutId);
    if (signal) signal.removeEventListener("abort", abortRequest);
  }
}

async function fetchRegionalSoil(latitude, longitude, signal) {
  const exactEstimate = await fetchSoilAt(latitude, longitude, signal);
  if (exactEstimate.available) {
    return {
      ...exactEstimate,
      requestedLatitude: latitude,
      requestedLongitude: longitude,
    };
  }

  const latitudeOffset = 0.01;
  const longitudeOffset = latitudeOffset / Math.max(0.25, Math.cos(latitude * Math.PI / 180));
  const nearbyCoordinates = [
    { latitude: latitude + latitudeOffset, longitude },
    { latitude: latitude - latitudeOffset, longitude },
    { latitude, longitude: longitude + longitudeOffset },
    { latitude, longitude: longitude - longitudeOffset },
  ].filter((point) => point.latitude >= -90 && point.latitude <= 90);
  const nearbyEstimates = await Promise.all(nearbyCoordinates.map(async (point) => {
    try {
      return await fetchSoilAt(point.latitude, point.longitude, signal);
    } catch (error) {
      if (error.name === "AbortError") throw error;
      return { error };
    }
  }));
  const availableEstimates = nearbyEstimates
    .filter((estimate) => estimate.available)
    .map((estimate) => ({
      ...estimate,
      distanceKm: distanceKm(latitude, longitude, {
        latitude: String(estimate.sampleLatitude),
        longitude: String(estimate.sampleLongitude),
      }),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  if (availableEstimates.length) {
    return {
      ...availableEstimates[0],
      isNearbyEstimate: true,
      requestedLatitude: latitude,
      requestedLongitude: longitude,
    };
  }

  const serviceError = nearbyEstimates.find((estimate) => estimate.error)?.error;
  if (serviceError) throw serviceError;
  return {
    ...exactEstimate,
    requestedLatitude: latitude,
    requestedLongitude: longitude,
  };
}

function weatherDescription(code) {
  if (code === 0) return "Clear sky";
  if ([1, 2].includes(code)) return "Mainly clear";
  if (code === 3) return "Overcast";
  if ([45, 48].includes(code)) return "Fog";
  if (code >= 51 && code <= 67) return "Drizzle or rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code >= 95) return "Thunderstorm";
  return "Current conditions";
}

function distanceKm(latitude, longitude, reference) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const lat1 = radians(latitude);
  const lat2 = radians(Number(reference.latitude));
  const deltaLat = lat2 - lat1;
  const deltaLon = radians(Number(reference.longitude) - longitude);
  const haversine = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function scoreCrops(profile, weather) {
  const altitude = finiteNumber(profile.altitude);
  const latitude = finiteNumber(profile.latitude);
  const longitude = finiteNumber(profile.longitude);
  const irrigation = profile.waterSource;
  const waterMatch = {
    Rainfed: { low: 22, steady: 5, high: -25 },
    "Canal / river": { low: 10, steady: 18, high: 22 },
    Borewell: { low: 14, steady: 19, high: 18 },
    "Other / mixed": { low: 15, steady: 14, high: 8 },
  };

  return CROP_GUIDE.map((crop) => {
    let score = 55 + (waterMatch[irrigation]?.[crop.water] ?? 8);
    let zoneDistance = null;
    if (latitude !== null && longitude !== null) {
      const distances = [
        distanceKm(latitude, longitude, REGIONAL_REFERENCES.sathyamangalam),
        distanceKm(latitude, longitude, REGIONAL_REFERENCES.bhavanisagar),
      ];
      zoneDistance = crop.zone === "bhavani"
        ? distances[1]
        : crop.zone === "sathyamangalam"
          ? distances[0]
          : Math.min(...distances);
      score += Math.max(0, 12 - zoneDistance * 0.8);
    }
    if (altitude !== null && crop.maxAltitude !== null && altitude > crop.maxAltitude) {
      score -= Math.min(30, (altitude - crop.maxAltitude) / 50);
    }
    if (weather?.temperature !== null && weather?.temperature !== undefined) {
      const temperatureRange = crop.name === "Paddy (rice)"
        ? [30, 32]
        : crop.name === "Turmeric"
          ? [20, 35]
          : crop.name === "Banana"
            ? [25, 30]
            : null;
      if (temperatureRange) {
        if (weather.temperature < temperatureRange[0]) score -= Math.min(10, (temperatureRange[0] - weather.temperature) * 1.5);
        if (weather.temperature > temperatureRange[1]) score -= Math.min(10, (weather.temperature - temperatureRange[1]) * 1.5);
      }
    }
    return {
      ...crop,
      score: Math.max(0, Math.min(99, Math.round(score))),
      zoneDistance,
    };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

function getAssessment(profile, soil, weather) {
  const factors = [];
  const ph = finiteNumber(profile.soilPh) ?? soil?.ph ?? null;
  const hasSoilContext = finiteNumber(profile.soilPh) !== null || Boolean(soil?.available);
  if (ph !== null && ph < 5.5) factors.push({ level: "watch", text: `Soil is acidic (pH ${ph.toFixed(1)}); ask a local soil lab about crop-specific lime requirements.` });
  if (ph !== null && ph > 7.5) factors.push({ level: "watch", text: `Soil is alkaline (pH ${ph.toFixed(1)}); confirm nutrient availability with a soil test.` });
  if (weather?.temperature >= 35) factors.push({ level: "warning", text: "High temperature today may increase crop water demand; check field moisture before irrigating." });
  if (weather?.rainChance >= 70) factors.push({ level: "watch", text: `Rain is likely today (${weather.rainChance}% forecast probability); check drainage and delay field operations if needed.` });
  if (weather?.wind >= 30) factors.push({ level: "watch", text: "Strong winds are forecast; consider support for tall or vulnerable crops." });
  if (!hasSoilContext) factors.push({ level: "watch", text: "Soil values are unavailable for this point and no field pH was entered. Soil-related assessment is incomplete; use a field soil test." });
  if (soil?.isNearbyEstimate) factors.push({ level: "watch", text: `Soil values are the nearest available model estimate, ${soil.distanceKm.toFixed(1)} km from the entered point; they may not represent this field.` });
  if (!weather) factors.push({ level: "watch", text: "Weather data is unavailable, so weather-related risks are not included in this assessment." });
  if (factors.length === 0) factors.push({ level: "good", text: "No major weather or soil flags were found in the available data. Continue routine field monitoring." });
  return factors;
}

function fmt(value, digits = 1) {
  return value === null || value === undefined || !Number.isFinite(Number(value)) ? "—" : Number(value).toFixed(digits);
}

export default function AgriAIPrototype() {
  const [initial] = useState(readSavedProfile);
  const [profile, setProfile] = useState(initial.profile);
  const [storageError, setStorageError] = useState(initial.error);
  const [weather, setWeather] = useState(null);
  const [soil, setSoil] = useState(null);
  const [weatherError, setWeatherError] = useState("");
  const [soilError, setSoilError] = useState("");
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [soilLoading, setSoilLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState("");
  const [assessmentReady, setAssessmentReady] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");
  const coordinates = useMemo(() => ({
    latitude: Number(profile.latitude),
    longitude: Number(profile.longitude),
  }), [profile.latitude, profile.longitude]);

  async function refreshWeather(latitude = profile.latitude, longitude = profile.longitude) {
    const lat = finiteNumber(latitude);
    const lon = finiteNumber(longitude);
    setWeather(null);
    setWeatherError("");
    if (lat === null || lat < -90 || lat > 90 || lon === null || lon < -180 || lon > 180) {
      setWeatherError("Enter valid latitude and longitude before loading weather.");
      setWeatherLoading(false);
      return;
    }
    setWeatherLoading(true);
    setUpdatedAt("");
    try {
      const result = await fetchWeather(lat, lon);
      setWeather(result);
      setUpdatedAt(new Date().toLocaleString());
    } catch (error) {
      setWeatherError(error.name === "AbortError" ? "" : error.message || "Could not load live weather.");
    } finally {
      setWeatherLoading(false);
    }
  }

  async function refreshSoil(latitude = profile.latitude, longitude = profile.longitude) {
    const lat = finiteNumber(latitude);
    const lon = finiteNumber(longitude);
    setSoil(null);
    setSoilError("");
    if (lat === null || lat < -90 || lat > 90 || lon === null || lon < -180 || lon > 180) {
      setSoilError("Enter valid latitude and longitude before loading regional soil data.");
      setSoilLoading(false);
      return;
    }
    setSoilLoading(true);
    try {
      const result = await fetchRegionalSoil(lat, lon);
      setSoil(result);
      if (!result.available) setSoilError("No SoilGrids estimate was found at or near this coordinate. Enter values from a field soil test.");
    } catch (error) {
      setSoilError(error.message || "Could not load regional soil estimates.");
    } finally {
      setSoilLoading(false);
    }
  }

  async function refreshAll() {
    setAssessmentReady(false);
    await Promise.all([
      refreshWeather(profile.latitude, profile.longitude),
      refreshSoil(profile.latitude, profile.longitude),
    ]);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetchWeather(coordinates.latitude, coordinates.longitude, controller.signal)
      .then((result) => {
        setWeather(result);
        setUpdatedAt(new Date().toLocaleString());
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          setWeatherError(error.message || "Could not load live weather.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setWeatherLoading(false);
      });
    fetchRegionalSoil(coordinates.latitude, coordinates.longitude, controller.signal)
      .then((result) => {
        setSoil(result);
        setSoilError(result.available ? "" : "No SoilGrids estimate was found at or near this coordinate. Enter values from a field soil test.");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setSoilError(error.message || "Could not load regional soil estimates.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setSoilLoading(false);
      });
    return () => controller.abort();
  }, [coordinates]);

  const rankedCrops = useMemo(() => scoreCrops(profile, weather), [profile, weather]);
  const currentSoil = soil?.requestedLatitude === coordinates.latitude
    && soil?.requestedLongitude === coordinates.longitude ? soil : null;
  const assessment = useMemo(() => getAssessment(profile, currentSoil || {}, weather), [profile, currentSoil, weather]);
  const hasEnvironmentalAlerts = assessment.some((item) => item.level !== "good");
  const altitude = finiteNumber(profile.altitude);
  const fieldLatitude = finiteNumber(profile.latitude);
  const fieldLongitude = finiteNumber(profile.longitude);
  const canAssess = altitude !== null && profile.waterSource !== ""
    && fieldLatitude !== null && fieldLatitude >= -90 && fieldLatitude <= 90
    && fieldLongitude !== null && fieldLongitude >= -180 && fieldLongitude <= 180;
  const soilPhValue = finiteNumber(profile.soilPh) ?? currentSoil?.ph ?? null;
  const locationTitle = profile.locationSource === "device"
    ? "Current device location"
    : `${profile.village || "Add village"}, ${profile.district || "Add district"}`;

  function resetRegionalSoil() {
    setSoil(null);
    setSoilError("");
    setSoilLoading(true);
  }

  function updateField(key) {
    return (event) => {
      const nextProfile = { ...profile, [key]: event.target.value };
      if (key === "altitude") nextProfile.altitudeSource = "manual";
      if (key === "latitude" || key === "longitude") {
        resetRegionalSoil();
        nextProfile.locationSource = "manual";
        if (profile.altitudeSource !== "manual") {
          nextProfile.altitude = "";
          nextProfile.altitudeSource = "manual";
          setLocationMessage("Coordinates changed. Recheck your location or enter the field altitude again.");
        }
      }
      setProfile(nextProfile);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
        setStorageError("");
      } catch {
        setStorageError("Farm details could not be saved. Check this browser's storage settings.");
      }
      setAssessmentReady(false);
    };
  }

  function persistProfile(nextProfile) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
      setStorageError("");
    } catch {
      setStorageError("Farm details could not be saved. Check this browser's storage settings.");
    }
  }

  function selectRegionalReference(referenceKey) {
    const reference = REGIONAL_REFERENCES[referenceKey];
    if (!reference) return;
    const nextProfile = {
      ...profile,
      village: referenceKey === "sathyamangalam" ? "Sathyamangalam" : "Bhavanisagar",
      district: reference.district,
      state: "Tamil Nadu",
      latitude: reference.latitude,
      longitude: reference.longitude,
      altitude: reference.altitude,
      altitudeSource: "regional-reference",
      locationSource: "regional-reference",
    };
    resetRegionalSoil();
    setProfile(nextProfile);
    setAssessmentReady(false);
    setLocationMessage(`${reference.name} reference selected. This is a regional reference point, not your exact field GPS.`);
    persistProfile(nextProfile);
  }

  function useCurrentLocation() {
    setLocationMessage("");
    if (!navigator.geolocation) {
      setLocationMessage("This browser does not support location access. Enter coordinates and altitude manually.");
      return;
    }

    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const latitude = coords.latitude.toFixed(6);
        const longitude = coords.longitude.toFixed(6);
        const nextProfile = { ...profile, latitude, longitude, locationSource: "device" };
        resetRegionalSoil();
        setProfile(nextProfile);
        setAssessmentReady(false);
        setLocationMessage("Location found. Looking up terrain elevation…");
        persistProfile(nextProfile);

        if (Number.isFinite(coords.altitude)) {
          const gpsAltitude = String(Math.round(coords.altitude));
          const updatedProfile = { ...nextProfile, altitude: gpsAltitude, altitudeSource: "gps" };
          setProfile(updatedProfile);
          persistProfile(updatedProfile);
          setLocationMessage(
            coords.altitudeAccuracy
              ? `Location found. GPS altitude: ${gpsAltitude} m (±${Math.round(coords.altitudeAccuracy)} m).`
              : `Location found. GPS altitude: ${gpsAltitude} m above sea level.`,
          );
          setLocationLoading(false);
          return;
        }

        fetchWeather(Number(latitude), Number(longitude))
          .then((result) => {
            setWeather(result);
            setUpdatedAt(new Date().toLocaleString());
            if (!Number.isFinite(result.elevation)) {
              setLocationMessage("Location found, but no elevation estimate was returned. Enter the altitude manually.");
              setLocationLoading(false);
              return;
            }
            const estimatedAltitude = String(Math.round(result.elevation));
            const updatedProfile = { ...nextProfile, altitude: estimatedAltitude, altitudeSource: "terrain-model" };
            setProfile(updatedProfile);
            persistProfile(updatedProfile);
            setLocationMessage(`Location found. Estimated elevation: ${Math.round(result.elevation)} m above sea level.`);
            setLocationLoading(false);
          })
          .catch((error) => {
            setLocationLoading(false);
            setLocationMessage(error.message || "Location found, but automatic elevation lookup failed. Enter altitude manually or try again.");
          });
      },
      (error) => {
        setLocationLoading(false);
        const messages = {
          1: "Location permission was denied. Allow location access in your browser or enter the details manually.",
          2: "Your location could not be determined. Try again outside or enter the details manually.",
          3: "Location request timed out. Try again or enter the details manually.",
        };
        setLocationMessage(messages[error.code] || "Could not get your location. Enter the details manually.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  function runAssessment() {
    if (!canAssess) return;
    setAssessmentReady(true);
  }

  return (
    <main className="farm-app">
      <header className="app-header">
        <a className="brand" href="#" aria-label="AgriAI Field Guide home">
          <span className="brand-icon"><Sprout size={22} /></span>
          <span><strong>fieldnote</strong><small>AGRI INTELLIGENCE</small></span>
        </a>
        <div className="header-right">
          <span className="live-indicator"><i /> FIELD DASHBOARD</span>
          <button type="button" className="button button-outline" onClick={refreshAll} disabled={weatherLoading || soilLoading}>
            <RefreshCw size={15} className={weatherLoading || soilLoading ? "spin" : ""} />
            {weatherLoading || soilLoading ? "Updating" : "Refresh data"}
          </button>
        </div>
      </header>

      <section className="welcome-band">
        <div className="welcome-copy">
          <div className="eyebrow light-eyebrow"><MapPin size={13} /> YOUR FARM · {locationTitle}</div>
          <h1>A clearer picture<br />of your field.</h1>
          <p>Weather, regional soil context and practical crop guidance, together in one place.</p>
        </div>
        <div className="welcome-mark" aria-hidden="true"><Leaf size={124} strokeWidth={0.8} /></div>
        <div className="weather-update">LOCAL CONDITIONS <span>{updatedAt ? `Updated ${updatedAt}` : "Connecting to live sources…"}</span></div>
      </section>

      {(storageError || weatherError || soilError) && (
        <div className="notice notice-warning" role="status">
          <AlertTriangle size={17} />
          <div>{storageError && <p>{storageError}</p>}{weatherError && <p>{weatherError}</p>}{soilError && <p>{soilError}</p>}</div>
        </div>
      )}

      <div className="dashboard-layout">
        <section className="panel profile-panel" aria-labelledby="profile-heading">
          <div className="panel-heading">
            <div><span className="eyebrow">01 / FARM PROFILE</span><h2 id="profile-heading">Your field details</h2></div>
            <span className="saved-badge"><Save size={13} /> Saved on this device</span>
          </div>
          <p className="panel-intro">Farm details are saved in this browser so you can return to them later. Use your device location to fill coordinates and estimate elevation, or enter them manually.</p>
          <button type="button" className="button button-outline location-button" onClick={useCurrentLocation} disabled={locationLoading}>
            <LocateFixed size={15} className={locationLoading ? "spin" : ""} />
            {locationLoading ? "Finding your location…" : "Use my current location"}
          </button>
          {locationMessage && <p className="location-message" role="status">{locationMessage}</p>}
          <div className="field-grid">
            <Field label="Farm / field name" value={profile.farmName} onChange={updateField("farmName")} placeholder="e.g. North plot" />
            <Field label="Village / town" value={profile.village} onChange={updateField("village")} />
            <Field label="District" value={profile.district} onChange={updateField("district")} />
            <Field label="State" value={profile.state} onChange={updateField("state")} />
            <Field label="Latitude" value={profile.latitude} onChange={updateField("latitude")} type="number" min="-90" max="90" step="any" />
            <Field label="Longitude" value={profile.longitude} onChange={updateField("longitude")} type="number" min="-180" max="180" step="any" />
            <Field label="Field altitude" value={profile.altitude} onChange={updateField("altitude")} type="number" min="0" step="1" suffix="m above sea level" placeholder="Required" />
            <Field label="Field area" value={profile.area} onChange={updateField("area")} type="number" min="0" step="any" suffix="acres" placeholder="Optional" />
            <label className="form-field">
              <span>Water source <b className="required">*</b></span>
              <select value={profile.waterSource} onChange={updateField("waterSource")}>
                <option value="">Select water access</option>
                <option>Rainfed</option>
                <option>Canal / river</option>
                <option>Borewell</option>
                <option>Other / mixed</option>
              </select>
            </label>
          </div>
          <div className="regional-reference-picker">
            <div className="reference-picker-heading">
              <strong>Use a regional reference point</strong>
              <span>APPROXIMATE TOWN BASELINES</span>
            </div>
            <div className="reference-buttons">
              {Object.entries(REGIONAL_REFERENCES).map(([key, reference]) => (
                <button key={key} type="button" onClick={() => selectRegionalReference(key)}>
                  <MapPin size={13} />
                  <span><strong>{reference.name}</strong><small>{reference.latitude}° N, {reference.longitude}° E · ~{reference.altitude} m</small></span>
                </button>
              ))}
            </div>
          </div>
          <div className="inline-hint"><MapPin size={14} /> Location access is requested only when you tap the button. GPS altitude is used when available; otherwise terrain data estimates elevation. Village, district and state labels remain editable.</div>
        </section>

        <section className="weather-panel" aria-labelledby="weather-heading">
          <div className="weather-topline">
            <div><span className="eyebrow">02 / LIVE WEATHER</span><h2 id="weather-heading">Right now</h2></div>
            <CloudSunIcon />
          </div>
          {weather ? (
            <>
              <div className="current-reading"><strong>{fmt(weather.temperature, 0)}°</strong><span>{weatherDescription(weather.weatherCode)}<small>{locationTitle}</small></span></div>
              <div className="weather-details">
                <WeatherItem icon={Droplets} label="Humidity" value={`${fmt(weather.humidity, 0)}%`} />
                <WeatherItem icon={CloudRain} label="Rain chance today" value={weather.rainChance === null ? "—" : `${fmt(weather.rainChance, 0)}%`} />
                <WeatherItem icon={Wind} label="Wind" value={`${fmt(weather.wind)} km/h`} />
                <WeatherItem icon={ThermometerSun} label="Day range" value={`${fmt(weather.low, 0)}° – ${fmt(weather.high, 0)}°`} />
                <WeatherItem icon={Activity} label="Precipitation now" value={`${fmt(weather.precipitation)} mm`} />
                <WeatherItem icon={Droplets} label="Modeled topsoil moisture" value={`${fmt(weather.surfaceMoisture, 3)} m³/m³`} />
              </div>
              <div className="source-line">Current model estimate · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo <ExternalLink size={11} /></a> · {weather.time} ({weather.timezone}) · Not an on-farm sensor</div>
            </>
          ) : (
            <div className="empty-data">
              <Cloud size={25} />
              <p>{weatherLoading ? "Loading current conditions…" : "Live weather is not available yet."}</p>
              {!weatherLoading && <button className="text-button" type="button" onClick={() => refreshWeather()}>Try again <ChevronRight size={14} /></button>}
            </div>
          )}
        </section>

        <section className="panel soil-panel" aria-labelledby="soil-heading">
          <div className="panel-heading">
            <div><span className="eyebrow">03 / SOIL PROFILE</span><h2 id="soil-heading">Regional soil context</h2></div>
            <span className="data-tag">0–5 cm model</span>
          </div>
          {currentSoil?.available ? (
            <>
              <div className="soil-stat-grid">
                <SoilStat label={currentSoil.isNearbyEstimate ? "Nearby model pH" : "Model pH"} value={currentSoil.ph === null ? "—" : fmt(currentSoil.ph)} />
                <SoilStat label="Organic carbon" value={currentSoil.organicCarbon === null ? "—" : `${fmt(currentSoil.organicCarbon)} g/kg`} />
                <SoilStat label="Nitrogen" value={currentSoil.nitrogen === null ? "—" : `${fmt(currentSoil.nitrogen, 2)} g/kg`} />
                <SoilStat label="Clay" value={currentSoil.clay === null ? "—" : `${fmt(currentSoil.clay)}%`} />
                <SoilStat label="Silt" value={currentSoil.silt === null ? "—" : `${fmt(currentSoil.silt)}%`} />
                <SoilStat label="Sand" value={currentSoil.sand === null ? "—" : `${fmt(currentSoil.sand)}%`} />
              </div>
              <div className="source-line">
                {currentSoil.isNearbyEstimate
                  ? `Nearest SoilGrids model point: ${fmt(currentSoil.sampleLatitude, 4)}°, ${fmt(currentSoil.sampleLongitude, 4)}° (${currentSoil.distanceKm.toFixed(1)} km away); not field-specific · `
                  : "SoilGrids model at entered coordinates; not a field test · "}
                <a href="https://www.isric.org/explore/soilgrids" target="_blank" rel="noreferrer">ISRIC SoilGrids <ExternalLink size={11} /></a>
              </div>
            </>
          ) : (
            <div className="empty-data soil-empty">
              <p>{soilLoading ? "Checking regional and nearby soil model points…" : soilError ? "Regional soil data could not be loaded. See the notice above or enter field-test values." : "No soil model estimate was found at or near these coordinates. Use field-test values if available."}</p>
              {!soilLoading && <button className="text-button" type="button" onClick={() => refreshSoil()}>Try again <ChevronRight size={14} /></button>}
            </div>
          )}
          <div className="soil-test-block">
            <div className="soil-test-heading"><div><strong>Use your soil-test results</strong><small>Optional: these values take priority over the regional model.</small></div><span>FIELD / LAB</span></div>
            <div className="soil-inputs">
              <Field label="Soil pH" value={profile.soilPh} onChange={updateField("soilPh")} type="number" min="0" max="14" step="0.1" placeholder={currentSoil?.ph === null || currentSoil?.ph === undefined ? "Add test result" : `Model ${fmt(currentSoil.ph)}`} />
              <Field label="Nitrogen (N)" value={profile.nitrogen} onChange={updateField("nitrogen")} type="number" min="0" step="any" suffix="kg/ha" placeholder="Optional" />
              <Field label="Phosphorus (P)" value={profile.phosphorus} onChange={updateField("phosphorus")} type="number" min="0" step="any" suffix="kg/ha" placeholder="Optional" />
              <Field label="Potassium (K)" value={profile.potassium} onChange={updateField("potassium")} type="number" min="0" step="any" suffix="kg/ha" placeholder="Optional" />
            </div>
          </div>
        </section>

        <section className="panel altitude-panel">
          <div className="altitude-icon"><Gauge size={21} /></div>
          <div>
            <span className="eyebrow">FIELD ELEVATION</span>
            <strong>{altitude === null ? "Altitude needed" : `${fmt(altitude, 0)} m`}</strong>
            <p>{profile.altitudeSource === "terrain-model" ? "Terrain-model estimate · stored locally" : profile.altitudeSource === "gps" ? "Device GPS altitude · stored locally" : profile.altitudeSource === "regional-reference" ? "Approximate town baseline · stored locally" : "Entered by you · stored locally"}</p>
          </div>
          <div className="altitude-coordinate"><MapPin size={14} /> {fmt(profile.latitude, 4)}°, {fmt(profile.longitude, 4)}°</div>
        </section>

        <section className="regional-context-panel" aria-labelledby="regional-context-heading">
          <div className="regional-context-heading">
            <div><span className="eyebrow">SATHYAMANGALAM / ERODE</span><h2 id="regional-context-heading">Regional reference guide</h2></div>
            <span className="data-tag">Supplied regional report</span>
          </div>
          <div className="regional-context-grid">
            <div><span>Sathyamangalam town</span><strong>~239 m</strong><small>11.4986° N, 77.2456° E</small></div>
            <div><span>Bhavanisagar reference</span><strong>~285 m</strong><small>11.4790° N, 77.1420° E</small></div>
            <div><span>Reported regional topographic range</span><strong>184–1,724 m</strong><small>Report also cites ~584 m average; not field-specific</small></div>
          </div>
          <p>Crop “best zones” are agro-ecological reference areas only. The report notes that exact per-crop farm GPS points are not published; use device GPS or a verified field survey for your plot.</p>
        </section>

        <section className="assessment-panel" aria-labelledby="assessment-heading">
          <div className="assessment-head">
            <div><span className="eyebrow light-eyebrow">04 / FIELD ASSESSMENT</span><h2 id="assessment-heading">What to grow next</h2><p>Compared against the report’s Erode crop zones, elevation guidance, water access and available weather.</p></div>
            <button type="button" className="button button-cream" onClick={runAssessment} disabled={!canAssess}><Activity size={16} /> Generate assessment</button>
          </div>
          {!canAssess && (
            <div className="assessment-prompt">
              <span><AlertTriangle size={16} /></span>
              <p>To generate your field guide, enter valid <strong>field coordinates</strong> and <strong>altitude</strong>, then choose a <strong>water source</strong>. Soil and weather gaps will be shown as limitations instead of blocking the assessment.</p>
            </div>
          )}
          {canAssess && assessmentReady && (
            <div className="assessment-results">
              <div className="result-column">
                <div className="result-title"><span>01</span><div><h3>Crop suitability shortlist</h3><p>Indicative fit index, highest to lowest · not an official TNAU score</p></div></div>
                <div className="crop-list">
                  {rankedCrops.map((crop, index) => (
                    <article className={`crop-row ${index === 0 ? "crop-row-best" : ""}`} key={crop.name}>
                      <div className="crop-rank">{String(index + 1).padStart(2, "0")}</div>
                      <div className="crop-info">
                        <strong>{crop.name}{index === 0 && <span className="best-pill">TOP MATCH</span>}</strong>
                        <p>{crop.note}</p>
                        <div className="crop-detail"><span><b>Best-fit zone:</b> {crop.bestZone}</span><span><b>Altitude:</b> {crop.maxAltitude === null ? "Plains / verify field elevation" : `Sea level–${crop.maxAltitude} m (report reference)`}</span></div>
                        <div className="crop-detail"><span><b>Varieties:</b> {crop.varieties}</span><span><b>Climate:</b> {crop.climate}</span></div>
                        <div className="crop-nutrients"><b>NPK / nutrient guide:</b> {crop.nutrients}</div>
                      </div>
                      <div className="crop-score">
                        <strong>{crop.score}</strong><small>fit index</small>
                        <div className="crop-score-track" aria-hidden="true"><span style={{ width: `${crop.score}%` }} /></div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
              <div className="result-column">
                <div className="result-title"><span>02</span><div><h3>Field condition diagnosis</h3><p>Environmental conditions to keep an eye on</p></div></div>
                <div className="field-notes">
                  <div className={`diagnosis-summary ${hasEnvironmentalAlerts ? "diagnosis-attention" : ""}`}>
                    {hasEnvironmentalAlerts ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
                    <div><strong>{hasEnvironmentalAlerts ? "Conditions need attention" : "No major environmental flags"}</strong><p>Based on available weather and soil context; disease identification requires a field inspection.</p></div>
                  </div>
                  {assessment.map((item, index) => <div key={index} className={`assessment-note note-${item.level}`}><span>{item.level === "good" ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}</span>{item.text}</div>)}
                  {soilPhValue !== null && <div className="assessment-note note-neutral"><span><Activity size={15} /></span>Recommendation uses {profile.soilPh !== "" ? "your entered soil-test pH" : "regional modeled pH"} ({fmt(soilPhValue)}).</div>}
                  {Object.values(profile).some((value) => value !== "") && (
                    <div className="note-recommendation"><Leaf size={15} /> Confirm seed variety, sowing window and nutrient rates with the nearest Tamil Nadu Agriculture Department / KVK office before planting.</div>
                  )}
                </div>
              </div>
            </div>
          )}
          <div className="advisory-footer"><AlertTriangle size={14} /> Crop fit index is an app-generated comparison, not a TNAU rating or yield forecast. NPK figures and zone notes are from the supplied regional report; confirm crop, season, soil test and fertilizer schedule with TNAU / KVK before use.</div>
          <div className="crop-source-links">
            <span>REPORT REFERENCES</span>
            <a href="https://agritech.tnau.ac.in/expert_system/banana/cli.html" target="_blank" rel="noreferrer">TNAU Banana Expert System <ExternalLink size={11} /></a>
            <a href="https://agritech.tnau.ac.in/govt_schemes_services/pdf/NADP/6.%20Erode%20DAP%20Final%20Report%202017-18.pdf" target="_blank" rel="noreferrer">Erode District Agricultural Plan <ExternalLink size={11} /></a>
          </div>
        </section>
      </div>
      <PlantHealthChecker />
      <footer className="page-footer"><span>FIELDNOTE <i>·</i> SATHYAMANGALAM FIELD CONSOLE</span><span>Weather: Open-Meteo <i>·</i> Soil: ISRIC SoilGrids <i>·</i> Farm details stay in this browser</span></footer>
    </main>
  );
}

function PlantHealthChecker() {
  const [crop, setCrop] = useState("Turmeric");
  const [selectedIds, setSelectedIds] = useState([]);
  const [otherSymptoms, setOtherSymptoms] = useState("");
  const [checked, setChecked] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [imageAnalysis, setImageAnalysis] = useState(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState("");
  const symptomOptions = HEALTH_CHECKS[crop];
  const findings = symptomOptions.filter((option) => selectedIds.includes(option.id));

  useEffect(() => {
    if (!imagePreviewUrl) return undefined;
    return () => URL.revokeObjectURL(imagePreviewUrl);
  }, [imagePreviewUrl]);

  function chooseCrop(event) {
    setCrop(event.target.value);
    setSelectedIds([]);
    setOtherSymptoms("");
    setChecked(false);
    setImageAnalysis(null);
  }

  function toggleSymptom(id) {
    setSelectedIds((current) => current.includes(id)
      ? current.filter((selectedId) => selectedId !== id)
      : [...current.filter((selectedId) => selectedId !== "no-visible-symptoms"), id]);
    setChecked(false);
    setImageAnalysis(null);
  }

  function chooseNoSymptoms() {
    setSelectedIds((current) => current.includes("no-visible-symptoms") ? [] : ["no-visible-symptoms"]);
    setChecked(false);
    setImageAnalysis(null);
  }

  function reset() {
    setSelectedIds([]);
    setOtherSymptoms("");
    setChecked(false);
    setImageFile(null);
    setImagePreviewUrl("");
    setImageAnalysis(null);
    setImageError("");
  }

  function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setImageError("Choose a JPEG, PNG or WebP photo.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setImageError("The photo must be 6 MB or smaller.");
      return;
    }

    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setImageAnalysis(null);
    setImageError("");
  }

  async function analyzeImage() {
    if (!imageFile || imageLoading) return;
    setImageLoading(true);
    setImageAnalysis(null);
    setImageError("");
    try {
      const imageDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string"
          ? resolve(reader.result)
          : reject(new Error("Could not read the selected photo."));
        reader.onerror = () => reject(new Error("Could not read the selected photo."));
        reader.readAsDataURL(imageFile);
      });
      const response = await fetch("/api/plant-health/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl,
          crop,
          symptoms: findings.map((finding) => finding.label),
          notes: otherSymptoms.trim(),
        }),
      });
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Photo-analysis API is unavailable. Stop and restart the preview server, then try again.");
        }
        const contentType = response.headers.get("content-type") || "";
        let errorMessage = `Photo analysis failed (HTTP ${response.status}).`;
        if (contentType.includes("application/json")) {
          const errorResult = await response.json();
          errorMessage = errorResult.error || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Photo-analysis server did not return JSON. Check the server setup.");
      }
      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error("Photo-analysis server returned an invalid response. Try again.");
      }
      setImageAnalysis(result.assessment);
    } catch (error) {
      setImageError(error.message || "Photo analysis could not be completed. Try again.");
    } finally {
      setImageLoading(false);
    }
  }

  return (
    <section className="health-check-panel" aria-labelledby="health-check-heading">
      <div className="health-check-header">
        <div>
          <span className="eyebrow">OPTIONAL / PLANT HEALTH</span>
          <h2 id="health-check-heading">Check plant health from a photo</h2>
          <p>Upload a clear crop photo for an AI-assisted assessment, or screen symptoms manually.</p>
        </div>
        <div className="health-icon"><Leaf size={22} /></div>
      </div>

      <div className="health-check-layout">
        <div className="health-inputs">
          <label className="form-field health-crop-select">
            <span>Crop being checked</span>
            <select value={crop} onChange={chooseCrop} disabled={imageLoading}>
              {Object.keys(HEALTH_CHECKS).map((cropName) => <option key={cropName}>{cropName}</option>)}
            </select>
          </label>

          <div className="plant-photo-field">
            <span className="plant-photo-label">Plant photo</span>
            <label className="plant-photo-picker">
              <ImagePlus size={18} />
              <span><strong>{imageFile ? "Choose a different photo" : "Choose a photo"}</strong><small>Camera, gallery or downloaded image · JPEG, PNG or WebP · up to 6 MB</small></span>
              <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={chooseImage} disabled={imageLoading} />
            </label>
            {imagePreviewUrl && (
              <div className="plant-photo-preview">
                <img src={imagePreviewUrl} alt="Selected crop for plant health analysis" />
                <div><strong>{imageFile?.name}</strong><small>Preview stays in this browser until you request analysis.</small></div>
                <button type="button" className="photo-remove" onClick={() => {
                  setImageFile(null);
                  setImagePreviewUrl("");
                  setImageAnalysis(null);
                  setImageError("");
                }} aria-label="Remove selected plant photo" disabled={imageLoading}><Trash2 size={15} /></button>
              </div>
            )}
            {imageError && <p className="plant-photo-error" role="alert">{imageError}</p>}
            <button type="button" className="button button-health photo-analyze-button" onClick={analyzeImage} disabled={!imageFile || imageLoading}>
              {imageLoading ? <LoaderCircle size={15} className="spin" /> : <Upload size={15} />}
              {imageLoading ? "Analyzing photo…" : "Analyze photo"}
            </button>
            <small className="photo-privacy-note">When you click Analyze, the photo and selected crop are sent to OpenAI. API usage may incur charges; the app does not save the photo.</small>
          </div>

          <fieldset className="symptom-fieldset">
            <legend>Which symptoms are present?</legend>
            <div className="symptom-options">
              {symptomOptions.map((option) => (
                <label key={option.id} className={`symptom-option ${selectedIds.includes(option.id) ? "symptom-selected" : ""}`}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(option.id)}
                    onChange={() => toggleSymptom(option.id)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
              <label className={`symptom-option ${selectedIds.includes("no-visible-symptoms") ? "symptom-selected" : ""}`}>
                <input
                  type="checkbox"
                  checked={selectedIds.includes("no-visible-symptoms")}
                  onChange={chooseNoSymptoms}
                />
                <span>No visible symptoms at this time</span>
              </label>
            </div>
          </fieldset>

          <label className="form-field other-symptom-field">
            <span>Other details (optional)</span>
            <textarea
              value={otherSymptoms}
              onChange={(event) => {
                setOtherSymptoms(event.target.value);
                setChecked(false);
                setImageAnalysis(null);
              }}
              rows={2}
              maxLength={500}
              placeholder="Describe where symptoms appear, when they started, and how quickly they are spreading."
            />
          </label>
          <div className="health-actions">
            <button type="button" className="button button-health" onClick={() => setChecked(true)} disabled={(!selectedIds.length && !otherSymptoms.trim()) || imageLoading}>
              <Activity size={15} /> Review symptoms
            </button>
            <button type="button" className="health-clear" onClick={reset} disabled={imageLoading || (!selectedIds.length && !otherSymptoms && !imageFile && !imageAnalysis && !imageError)}>
              Clear
            </button>
          </div>
        </div>

        <div className="health-results" aria-live="polite">
          {imageLoading && (
            <div className="photo-analysis-loading" role="status"><LoaderCircle size={21} className="spin" /><strong>Reviewing visible plant details…</strong><p>This can take a few seconds. Keep this page open.</p></div>
          )}
          {imageAnalysis && (
            <article className="photo-analysis-result">
              <div className="health-result-heading">
                <span className="health-result-status"><Leaf size={14} /> PHOTO ASSESSMENT</span>
                <small>{imageAnalysis.confidence} visual confidence</small>
              </div>
              <p className="photo-assessment-summary">{imageAnalysis.summary}</p>
              <p className="photo-assessment-crop"><strong>Crop:</strong> {imageAnalysis.crop}</p>
              {imageAnalysis.imageQuality && <p className="photo-image-quality"><strong>Image quality:</strong> {imageAnalysis.imageQuality}</p>}
              {!imageAnalysis.isPlant ? (
                <p className="photo-no-issues">No plant assessment is available for this image.</p>
              ) : imageAnalysis.possibleIssues?.length ? (
                <div className="health-finding-list">
                  {imageAnalysis.possibleIssues.map((issue, index) => (
                    <article className="health-finding" key={`${issue.name}-${index}`}>
                      <div className="finding-title"><div><span className="finding-category">{issue.likelihood} match</span><h3>{issue.name}</h3></div><AlertTriangle size={17} /></div>
                      <p className="finding-symptom"><strong>Visible signs:</strong> {issue.signs}</p>
                      {issue.actions?.length > 0 && <div className="finding-remedy"><strong>Safer first steps</strong><ul>{issue.actions.map((action, actionIndex) => <li key={actionIndex}>{action}</li>)}</ul></div>}
                    </article>
                  ))}
                </div>
              ) : <p className="photo-no-issues">No specific disease or pest pattern could be identified from this image.</p>}
              {imageAnalysis.seekHelp && <p className="photo-seek-help"><strong>When to get local help:</strong> {imageAnalysis.seekHelp}</p>}
            </article>
          )}
          {!imageAnalysis && !imageLoading && !checked && (
            <div className="health-empty">
              <span><ImagePlus size={19} /></span>
              <strong>Photo and symptom screening</strong>
              <p>Choose a plant photo to request AI-assisted visual screening. You can also select symptoms for the rule-based check.</p>
            </div>
          )}
          {checked && selectedIds.includes("no-visible-symptoms") ? (
            <div className="health-no-match">
              <CheckCircle2 size={20} />
              <strong>No visible symptoms reported</strong>
              <p>No treatment is suggested by this check. Continue routine field scouting and recheck if new symptoms appear.</p>
            </div>
          ) : checked && findings.length ? (
            <div className="health-finding-list">
              <div className="health-result-heading">
                <span className="health-result-status"><AlertTriangle size={14} /> POSSIBLE MATCHES</span>
                <small>{findings.length} symptom pattern{findings.length === 1 ? "" : "s"} selected</small>
              </div>
              {findings.map((finding) => (
                <article className="health-finding" key={finding.id}>
                  <div className="finding-title">
                    <div><span className="finding-category">{finding.category}</span><h3>{finding.issue}</h3></div>
                    <AlertTriangle size={17} />
                  </div>
                  <p className="finding-symptom"><strong>Selected sign:</strong> {finding.label}</p>
                  <div className="finding-remedy"><strong>Safe first steps</strong><p>{finding.action}</p></div>
                </article>
              ))}
              {otherSymptoms.trim() && <div className="other-symptoms-note"><strong>Additional note:</strong> {otherSymptoms.trim()} This detail is not automatically diagnosed; include it when asking an extension officer.</div>}
            </div>
          ) : checked ? (
            <div className="health-no-match">
              <CheckCircle2 size={20} />
              <strong>No listed pattern selected</strong>
              <p>{otherSymptoms.trim() ? "The extra symptoms you described are not matched automatically. Record photos and ask your local KVK / agriculture officer to inspect the crop." : "Choose one or more visible symptoms to see possible matches."}</p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="health-disclaimer">
        <AlertTriangle size={14} />
        <span>AI photo results and symptom matches are preliminary possibilities, not a confirmed diagnosis. Image quality, crop stage and lookalike symptoms can affect results. Follow low-risk steps only and confirm serious or spreading problems with TNAU / KVK; no pesticide prescription is provided.</span>
        <a href="https://agritech.tnau.ac.in/" target="_blank" rel="noreferrer">TNAU Agritech <ExternalLink size={11} /></a>
      </div>
    </section>
  );
}

function Field({ label, value, onChange, type = "text", step, min, max, suffix, placeholder }) {
  return (
    <label className="form-field">
      <span>{label}{["Field altitude", "Water source"].includes(label) && <b className="required"> *</b>}</span>
      <div className={`input-wrap ${suffix ? "has-suffix" : ""}`}>
        <input type={type} value={value} onChange={onChange} step={step} min={min} max={max} placeholder={placeholder || "Enter value"} />
        {suffix && <small>{suffix}</small>}
      </div>
    </label>
  );
}

function WeatherItem({ icon: Icon, label, value }) {
  return <div className="weather-item"><Icon size={15} /><span>{label}</span><strong>{value}</strong></div>;
}

function SoilStat({ label, value }) {
  return <div className="soil-stat"><span>{label}</span><strong>{value}</strong></div>;
}

function CloudSunIcon() {
  return <span className="weather-icon"><Cloud size={23} /><span>✦</span></span>;
}
