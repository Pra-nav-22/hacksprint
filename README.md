# AgriAI Fieldnote — Sathyamangalam Farm Dashboard

## Problem Statement
Farmers often need to combine local weather, soil information, field elevation
and water access before making crop-planning decisions. This dashboard brings
those details together for a field near Sathyamangalam, Tamil Nadu.

## Description
AgriAI Fieldnote is a responsive, single-page farm dashboard. Farmers can
use their device location to fill in coordinates and altitude when available,
or use a terrain-model elevation estimate. They can also enter water access
and soil-test results, and review live weather and regional soil estimates.
The dashboard then ranks a shortlist of crops using a transparent,
rule-based field-fit guide and shows regional crop notes, reported varieties,
elevation guidance and NPK references from the supplied Sathyamangalam / Erode
crop report.

## Key Features
- Farm profile for Sathyamangalam with editable coordinates, browser location
  opt-in, GPS altitude when available and terrain-model fallback
- Farm details and soil-test overrides saved in the current browser
- Current conditions and daily forecast from Open-Meteo
- Modeled topsoil moisture from the weather service
- Regional 0–5 cm soil estimates from ISRIC SoilGrids, clearly distinguished
  from field or laboratory measurements
- Crop suitability shortlist ordered from highest to lowest indicative score
- Regional reference points for Sathyamangalam (~239 m) and Bhavanisagar
  (~285 m), with one-click profile presets
- TNAU / Erode report crop notes for turmeric, banana, irrigated maize,
  groundnut, paddy, chilli and bhendi, including reported varieties and
  nutrient schedules
- Environmental risk notes and local agronomy follow-up guidance
- Optional plant-photo screening through the OpenAI vision API, with possible
  disease / pest matches, image-quality notes and cautious first steps
- Manual symptom screening as a separate fallback
- Responsive dashboard for desktop and mobile browsers

## Technologies Used
- Frontend: React 19 and JavaScript
- Build tool: Vite 8
- Styling: Tailwind CSS 4 and custom CSS
- Icons: Lucide React
- Weather data: Open-Meteo Forecast API
- Regional soil data: ISRIC SoilGrids REST API
- Photo analysis: OpenAI Responses API (server-side)
- Package manager: npm
- Browser persistence: localStorage

## Tools Used
- Visual Studio Code
- Git and GitHub
- npm
- Oxlint
- Modern web browser for testing

## Data and advisory notes
Weather requires an internet connection and is fetched for the entered
coordinates. The optional "Use my current location" action asks the browser
for permission and updates the coordinates. If the device provides GPS
altitude it is used; otherwise Open-Meteo's terrain model estimates it. The
terrain estimate is not a GPS altitude or survey measurement.
SoilGrids values are modeled estimates, not live field sensor readings. If
the requested map cell has no data, the dashboard checks four nearby points
and labels any returned value with its actual sample coordinates and distance.
Soil requests have a timeout and service failures are shown in the dashboard.
Nearby estimates are not field measurements; use a current soil test for
field-specific nutrient decisions.
Farm details remain in that browser's local storage. Crop scores are a
rule-based planning aid comparing report-zone proximity, water access,
reported altitude limits and available temperature guidance. They are not
official TNAU scores or a yield forecast. The supplied report says its
per-crop GPS zones are approximate and does not publish exact crop farm
coordinates. Verify the actual field, soil test, season and nutrient schedule
with the Tamil Nadu Agriculture Department or a local KVK before planting.
The field assessment can still run when soil or weather data is unavailable;
it identifies those data gaps as limitations rather than treating missing
measurements as confirmed safe conditions.

The optional plant-health checker accepts JPEG, PNG and WebP photos up to
6 MB. The photo is sent to OpenAI only after the user selects **Analyze photo**;
the application does not store it. Provider data handling follows the OpenAI
API terms and usage may incur OpenAI charges. Do not upload sensitive images.
Photo results and manually matched
symptoms are preliminary possibilities, not confirmed diagnoses. Suggested
first steps are general, non-chemical guidance. Confirm the cause and any
treatment with a qualified local agriculture professional before use.
Image analysis requires an OpenAI API key configured on the server; never put
the key in frontend code or commit it to the repository. The default vision
model is `gpt-4o-mini`; set `OPENAI_VISION_MODEL` on the server to override it.
Create the key in the account owner's [OpenAI Platform API keys](https://platform.openai.com/api-keys)
page and ensure that API usage is enabled for its project. For local setup,
copy `.env.example` to `.env` and add the key there; `.env` is ignored by Git.
If analysis reports HTTP 429, check the API project's billing, credits, spending
limits and rate limits. A ChatGPT subscription does not include API credits.
The API applies a basic in-memory limit of 10 photo checks per minute per
connection. For a public deployment, also configure rate limiting at the
hosting platform or trusted reverse proxy.

The regional crop guidance and values above are transcribed from the
user-supplied "TNAU Crop Details - Sathyamangalam / Erode GPS & Altitude
Guide"; the dashboard links to the TNAU Banana Expert System and Erode
District Agricultural Plan as supporting references.

## Team Members
Team ID: 50

| Name | Roll Number | Role |
|---|---|---|
| VISHWA PRANAV D | 7376252IT381 | Team lead, project management and system architecture |
| GOKULNAATH R R | 7376252IT166 | AI/ML model development, prediction and evaluation |
| GOKUL KANNA M | 7376252IT162 | Computer vision, image processing and disease classification |
| DHARSHINI U | 7376252IT147 | IoT, sensors, data collection and preprocessing |
| PRARTHANA A | 7376252BT179 | Full-stack development, dashboard and AI integration |
| SUGIRTHA A V | 7376252AL230 | Research, UI/UX design, documentation and demo preparation |

## How to Run
1. Clone the repository:
   ```powershell
   git clone https://github.com/Pra-nav-22/hacksprint.git
   cd hacksprint
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Configure the key locally if photo analysis is needed:
   ```powershell
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   notepad .env
   ```
   Add `OPENAI_API_KEY=<your key>` to `.env`. Never share or commit this file.
4. Start the development server:
   ```powershell
   npm run dev
   ```
5. Open the local address printed in the terminal, usually
   `http://localhost:5173/`.

The development server handles the photo-analysis API through Vite. For a
production-style run, build the app and start the included Node server:

```powershell
npm run build
npm run start
```

The production server serves the built dashboard and the `/api/plant-health/analyze`
endpoint on port `3000` (or the port in `PORT`). Keep `OPENAI_API_KEY` in the
hosting provider's server-side secret settings.
Use `npm run preview` for a production-style local preview that builds the app
and starts the dashboard and photo-analysis API together on port `4173`. Stop
any older preview process first. The server logs a warning when the key is
missing; photo analysis will return a configuration error until the key is set.

To validate the source:

```powershell
npm run lint
npm test
```

To create and preview a production build (set the key in the same terminal):

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
npm run preview
```
