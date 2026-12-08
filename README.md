# INTEGRATED ENVIRONMENT INTELLIGENCE AND PRECISION AGRICULTURAL SYSTEM

## Problem Statement
Farmers often use separate tools for weather forecasting, soil monitoring,
irrigation, crop tracking and disease detection. These disconnected systems
make it difficult to combine environmental and crop-health information into
one clear, timely decision. Farmers therefore need better support for
reducing resource waste, detecting crop stress early and improving yields.

## Description
The AgriAI Field Console is a web-based prototype for integrated agricultural
decision support. It uses an eight-step workflow to collect field and crop
details, display weather and soil conditions, receive a crop image, analyze
leaf tissue, identify a possible diagnosis and provide irrigation and
crop-care recommendations in a farmer-friendly dashboard.

The prototype combines browser-based visual analysis with a guided interface.
It also links weather, soil and crop-health factors when determining stress
and risk, rather than presenting these factors as isolated observations.

## Key Features
- Guided eight-step field-console workflow
- Crop and farm-location selection
- Simulated weather display and environmental risk indicators
- Soil moisture, pH and NPK information
- Leaf-image upload and sample-scan option
- Pixel-based browser analysis of uploaded crop images
- Disease and crop-stress diagnosis with confidence and severity
- Irrigation, crop-care and follow-up recommendations
- Consolidated results dashboard with crop-health alerts
- Responsive interface for desktop and mobile browsers

## Technologies Used
- Frontend: React 19 and JavaScript
- Build tool: Vite 8
- Styling: Tailwind CSS 4 and CSS
- Icons: Lucide React
- Image processing: Browser Canvas API
- Package manager: npm
- AI concept areas: computer vision, machine learning and environmental analytics

## Tools Used
- Visual Studio Code
- Git and GitHub
- npm
- Oxlint
- Modern web browser for testing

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
