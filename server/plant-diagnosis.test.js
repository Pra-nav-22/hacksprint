import assert from "node:assert/strict";
import { Readable } from "node:stream";
import test from "node:test";
import { handlePlantDiagnosis, parseImageDataUrl } from "./plant-diagnosis.js";

function makeRequest(body, method = "POST", remoteAddress = "test-client") {
  const request = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  request.method = method;
  request.headers = { "content-type": "application/json" };
  request.socket = { remoteAddress };
  return request;
}

function makeResponse() {
  return {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(body) {
      this.body = body;
    },
  };
}

async function postDiagnosis(body, remoteAddress) {
  const response = makeResponse();
  await handlePlantDiagnosis(makeRequest(body, "POST", remoteAddress), response);
  return { ...response, json: JSON.parse(response.body) };
}

test("accepts supported image data URLs only when the file signature matches", () => {
  const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const pngUrl = `data:image/png;base64,${pngBytes.toString("base64")}`;
  const falseJpegUrl = `data:image/jpeg;base64,${pngBytes.toString("base64")}`;

  assert.equal(parseImageDataUrl(pngUrl).mimeType, "image/png");
  assert.equal(parseImageDataUrl(falseJpegUrl), null);
  assert.equal(parseImageDataUrl("data:image/svg+xml;base64,PHN2Zz4="), null);
});

test("rejects unsupported methods and malformed images", async () => {
  const methodResponse = makeResponse();
  await handlePlantDiagnosis(makeRequest(undefined, "GET"), methodResponse);
  assert.equal(methodResponse.statusCode, 405);

  const { statusCode, json } = await postDiagnosis({ imageDataUrl: "not-an-image", crop: "Turmeric" }, "invalid-image-client");
  assert.equal(statusCode, 400);
  assert.match(json.error, /JPEG, PNG or WebP/);

  const nullBody = await postDiagnosis(null, "null-body-client");
  assert.equal(nullBody.statusCode, 400);
  assert.match(nullBody.json.error, /JSON object/);
});

test("reports missing server API configuration without calling the provider", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousFetch = globalThis.fetch;
  delete process.env.OPENAI_API_KEY;
  globalThis.fetch = async () => {
    throw new Error("Provider must not be called without a configured key.");
  };

  try {
    const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const result = await postDiagnosis({
      imageDataUrl: `data:image/png;base64,${pngBytes.toString("base64")}`,
      crop: "Turmeric",
    }, "missing-key-client");
    assert.equal(result.statusCode, 503);
    assert.match(result.json.error, /OPENAI_API_KEY/);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey !== undefined) process.env.OPENAI_API_KEY = previousKey;
  }
});

test("explains provider quota errors and rate limits separately", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousFetch = globalThis.fetch;
  process.env.OPENAI_API_KEY = "test-server-key";

  try {
    const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const imageDataUrl = `data:image/png;base64,${pngBytes.toString("base64")}`;
    const cases = [
      {
        code: "insufficient_quota",
        message: /quota|billing limit/i,
      },
      {
        code: "rate_limit_exceeded",
        message: /rate-limiting|rate limits/i,
      },
      {
        code: "unknown_429_code",
        message: /HTTP 429|rate limit|quota/i,
      },
    ];

    for (const [index, testCase] of cases.entries()) {
      globalThis.fetch = async () => new Response(JSON.stringify({
        error: { code: testCase.code },
      }), { status: 429, headers: { "Content-Type": "application/json" } });

      const result = await postDiagnosis({
        imageDataUrl,
        crop: "Turmeric",
      }, `provider-429-client-${index}`);

      assert.equal(result.statusCode, 503);
      assert.match(result.json.error, testCase.message);
    }
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
  }
});

test("returns a structured vision assessment without storing the response", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousFetch = globalThis.fetch;
  process.env.OPENAI_API_KEY = "test-server-key";
  const assessment = {
    isPlant: true,
    crop: "Turmeric",
    summary: "Visible leaf spotting needs closer inspection.",
    confidence: "moderate",
    possibleIssues: [],
    imageQuality: "The leaf is visible and in focus.",
    seekHelp: "Ask a local extension officer if symptoms spread.",
  };
  let requestPayload;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    requestPayload = JSON.parse(options.body);
    return new Response(JSON.stringify({
      output: [{ content: [{ type: "output_text", text: JSON.stringify(assessment) }] }],
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };

  try {
    const pngBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const imageDataUrl = `data:image/png;base64,${pngBytes.toString("base64")}`;
    const result = await postDiagnosis({
      imageDataUrl,
      crop: "Turmeric",
      symptoms: ["Brown spots"],
      notes: "",
    }, "successful-analysis-client");

    assert.equal(result.statusCode, 200);
    assert.deepEqual(result.json.assessment, assessment);
    assert.equal(requestPayload.store, false);
    assert.equal(requestPayload.input[0].content[1].image_url, imageDataUrl);
    assert.equal(requestPayload.model, "gpt-4o-mini");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
  }
});
