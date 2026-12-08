# AgriAI Field Console

AgriAI Field Console is a React and Vite prototype for integrated environmental intelligence and precision agriculture. It provides an eight-step guided workflow for field information, weather, soil, crop scanning, diagnosis, recommendations, and a final dashboard.

## Features

- Crop and farm-location selection
- Weather and soil information
- Crop image upload and preview
- Computer-vision analysis prototype
- Diagnosis and agricultural recommendations
- Responsive field-console dashboard

## Project Structure

```text
agri-ai-field-console/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── assets/
│   │   └── hero.png
│   ├── AgriAIPrototype.jsx
│   ├── App.jsx
│   ├── App.css
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

## Prerequisites

- Node.js 20 or newer
- npm

## Installation

```powershell
cd C:\Hackathon\agri-ai-field-console
npm install
```

## Run the Application

```powershell
npm run dev
```

Open `http://localhost:5173/` in a browser.

To expose the app on the local network:

```powershell
npm run dev -- --host 0.0.0.0
```

## Build for Production

```powershell
npm run build
```

Production output is created in `dist/`.

## Preview the Production Build

```powershell
npm run preview
```

## Run Validation

```powershell
npm run lint
```

## Main Source Files

- `src/main.jsx` — React application entry point
- `src/App.jsx` — renders the AgriAI prototype
- `src/AgriAIPrototype.jsx` — main eight-step interface
- `src/index.css` — global styles
- `src/App.css` — application styles
- `public/` — static icons and favicon

## Technology Stack

- React 19
- Vite 8
- Tailwind CSS 4
- Lucide React
- Oxlint
