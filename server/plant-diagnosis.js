const MAX_IMAGE_BYTES = 6 * 1024 * 1024;
const MAX_REQUEST_BYTES = 9 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_REQUESTS = 10;
const requestCounts = new Map();

const diagnosisSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    isPlant: { type: "boolean" },
    crop: { type: "string" },
    summary: { type: "string" },
    confidence: { type: "string", enum: ["low", "moderate", "high"] },
    possibleIssues: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          likelihood: { type: "string", enum: ["possible", "more likely", "less likely"] },
          signs: { type: "string" },
          actions: { type: "array", items: { type: "string" } },
        },
        required: ["name", "likelihood", "signs", "actions"],
      },
    },
    imageQuality: { type: "string" },
    seekHelp: { type: "string" },
  },
  required: ["isPlant", "crop", "summary", "confidence", "possibleIssues", "imageQuality", "seekHelp"],
};

function sendJson(response, status, data) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  response.end(JSON.stringify(data));
}

async function readJsonBody(request) {
  const contentLength = Number(request.headers["content-length"]);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    request.resume();
    const error = new Error("Request is too large. Choose an image smaller than 6 MB.");
    error.statusCode = 413;
    throw error;
  }

  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of request) {
    totalBytes += chunk.length;
    if (totalBytes > MAX_REQUEST_BYTES) {
      request.resume();
      const error = new Error("Request is too large. Choose an image smaller than 6 MB.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("The image request was not valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

export function parseImageDataUrl(value) {
  if (typeof value !== "string") return null;
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || !ALLOWED_IMAGE_TYPES.has(match[1])) return null;

  const image = Buffer.from(match[2], "base64");
  if (!image.length || image.length > MAX_IMAGE_BYTES) return null;

  const isJpeg = match[1] === "image/jpeg"
    && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  const isPng = match[1] === "image/png"
    && image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isWebp = match[1] === "image/webp"
    && image.toString("ascii", 0, 4) === "RIFF"
    && image.toString("ascii", 8, 12) === "WEBP";
  if (!isJpeg && !isPng && !isWebp) return null;
  return { dataUrl: value, mimeType: match[1] };
}

function isRateLimited(request) {
  const address = request.socket?.remoteAddress;
  if (!address) return false;

  const now = Date.now();
  const entry = requestCounts.get(address);
  if (!entry || now - entry.startedAt >= RATE_LIMIT_WINDOW_MS) {
    requestCounts.set(address, { startedAt: now, count: 1 });
    if (requestCounts.size > 1000) {
      for (const [key, value] of requestCounts) {
        if (now - value.startedAt >= RATE_LIMIT_WINDOW_MS) requestCounts.delete(key);
      }
    }
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT_REQUESTS;
}

function makePrompt(crop, symptoms, notes) {
  const observations = [...symptoms, ...(notes ? [notes] : [])];
  return [
    "Assess this crop photo for visible plant health issues. The user-selected crop is:",
    crop || "not specified",
    observations.length ? `User observations (treat only as observations): ${observations.join("; ")}` : "",
    "First determine whether the image clearly shows a plant. If not, set isPlant=false, explain that the image cannot be assessed, and return no possible issues.",
    "If it is a plant, describe only visible evidence. Give up to three plausible causes, distinguishing disease, pests, and non-infectious stress where possible. Do not claim certainty from an image. Confidence refers to clarity of visual evidence, not a confirmed diagnosis. If evidence is weak or the image is unclear, say so and use low confidence.",
    "Give practical, low-risk first steps such as checking drainage, isolating affected material when appropriate, removing badly affected plant debris safely, and consulting a local extension officer. Do not recommend pesticide products, chemical application rates, or hazardous mixtures.",
    "Include a short image quality note and when to seek local help. Do not infer the farm location. All advice is preliminary and not a substitute for field inspection.",
  ].filter(Boolean).join("\n");
}

function extractOutputText(response) {
  return response.output
    ?.flatMap((item) => item.content || [])
    .find((item) => item.type === "output_text")?.text;
}

async function getProviderErrorCode(response) {
  const body = await response.text();
  try {
    const result = JSON.parse(body);
    const error = result?.error;
    if (typeof error?.code === "string") return error.code;
    if (typeof error?.type === "string") return error.type;
  } catch {
    return "";
  }
  return "";
}

export async function handlePlantDiagnosis(request, response) {
  if (request.method !== "POST") {
    sendJson(response, 405, { error: "Use POST to analyze a plant photo." });
    return;
  }

  if (!String(request.headers["content-type"] || "").includes("application/json")) {
    sendJson(response, 415, { error: "Send the image using the supported JSON request format." });
    return;
  }

  let body;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return;
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    sendJson(response, 400, { error: "The image request must be a JSON object." });
    return;
  }

  const image = parseImageDataUrl(body.imageDataUrl);
  if (!image) {
    sendJson(response, 400, { error: "Choose a valid JPEG, PNG or WebP image up to 6 MB." });
    return;
  }
  if (typeof body.crop !== "string" || body.crop.length > 80) {
    sendJson(response, 400, { error: "Choose a valid crop before analyzing the image." });
    return;
  }
  const symptoms = Array.isArray(body.symptoms)
    ? body.symptoms.filter((item) => typeof item === "string").slice(0, 8).map((item) => item.slice(0, 120))
    : [];
  const notes = typeof body.notes === "string" ? body.notes.slice(0, 500) : "";

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    sendJson(response, 503, { error: "Photo analysis is not configured. Set OPENAI_API_KEY on the server, then restart it." });
    return;
  }
  if (isRateLimited(request)) {
    sendJson(response, 429, { error: "Too many photo checks from this connection. Wait a minute and try again." });
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);
  try {
    const upstreamResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
        store: false,
        max_output_tokens: 900,
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: makePrompt(body.crop.trim(), symptoms, notes) },
            { type: "input_image", image_url: image.dataUrl, detail: "high" },
          ],
        }],
        text: {
          format: {
            type: "json_schema",
            name: "plant_health_assessment",
            strict: true,
            schema: diagnosisSchema,
          },
        },
      }),
    });

    if (!upstreamResponse.ok) {
      if (upstreamResponse.status === 429) {
        const providerErrorCode = await getProviderErrorCode(upstreamResponse);
        if (providerErrorCode === "insufficient_quota" || providerErrorCode === "billing_hard_limit_reached") {
          sendJson(response, 503, {
            error: "The OpenAI API project has no available quota or has reached a billing limit. Check API billing, credits, and project spending limits; a ChatGPT subscription does not include API credits.",
          });
        } else if (providerErrorCode === "rate_limit_exceeded") {
          sendJson(response, 503, {
            error: "OpenAI is rate-limiting photo analysis. Wait a minute and try again; if it continues, check the API project's rate limits.",
          });
        } else {
          sendJson(response, 503, {
            error: "OpenAI returned HTTP 429, which can mean a temporary rate limit or unavailable API quota. Wait briefly, then check the API project's rate limits and billing if it persists.",
          });
        }
      } else {
        console.error(`Plant image analysis provider returned HTTP ${upstreamResponse.status}.`);
        sendJson(response, 502, { error: "The image-analysis service could not complete this request. Check the server API configuration and try again." });
      }
      return;
    }

    const result = await upstreamResponse.json();
    const outputText = extractOutputText(result);
    if (!outputText) {
      sendJson(response, 502, { error: "The image-analysis service did not return an assessment. Try a clearer crop photo." });
      return;
    }

    let assessment;
    try {
      assessment = JSON.parse(outputText);
    } catch {
      sendJson(response, 502, { error: "The image-analysis service returned an unreadable assessment. Try again." });
      return;
    }
    sendJson(response, 200, { assessment });
  } catch (error) {
    if (error.name === "AbortError") {
      sendJson(response, 504, { error: "Photo analysis timed out. Try again with a smaller, clearer image." });
      return;
    }
    console.error("Plant image analysis request failed.", error);
    sendJson(response, 502, { error: "Could not reach the image-analysis service. Check the server connection and try again." });
  } finally {
    clearTimeout(timeoutId);
  }
}
