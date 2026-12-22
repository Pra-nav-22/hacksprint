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
- Optional crop symptom screening with possible disease / pest patterns and
  low-risk first steps
- Responsive dashboard for desktop and mobile browsers

## Technologies Used
- Frontend: React 19 and JavaScript
- Build tool: Vite 8
- Styling: Tailwind CSS 4 and custom CSS
- Icons: Lucide React
- Weather data: Open-Meteo Forecast API
- Regional soil data: ISRIC SoilGrids REST API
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

The optional plant-health checker matches selected visible symptoms to
possible issues; it does not analyze images or confirm a diagnosis. Suggested
first steps are general, non-chemical guidance. Confirm the cause and any
treatment with a qualified local agriculture professional before use.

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
3. Start the development server:
   ```powershell
   npm run dev
   ```
4. Open the local address printed in the terminal, usually
   `http://localhost:5173/`.

To validate the source:

```powershell
npm run lint
```

To create and preview a production build:

```powershell
npm run build
npm run preview
```
