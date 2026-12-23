import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import "./server/load-env.js";
import { handlePlantDiagnosis } from "./server/plant-diagnosis.js";

function plantDiagnosisApi() {
  const middleware = (request, response, next) => {
    if (request.url !== "/" && request.url !== "") {
      next();
      return;
    }
    handlePlantDiagnosis(request, response);
  };

  const installMiddleware = (server) => {
    if (!process.env.OPENAI_API_KEY) {
      console.warn("Photo analysis is disabled until OPENAI_API_KEY is configured on the server.");
    }
    server.middlewares.use("/api/plant-health/analyze", middleware);
  };

  return {
    name: "plant-diagnosis-api",
    configureServer(server) {
      installMiddleware(server);
    },
    configurePreviewServer(server) {
      installMiddleware(server);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), plantDiagnosisApi()],
});