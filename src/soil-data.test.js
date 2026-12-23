import assert from "node:assert/strict";
import test from "node:test";
import { parseSoilModel } from "./soil-data.js";

function layer(name, mean, dFactor = 10) {
  return {
    name,
    unit_measure: { d_factor: dFactor },
    depths: [{ values: { mean } }],
  };
}

test("normalizes SoilGrids values to readable units", () => {
  const soil = parseSoilModel({
    layers: [
      layer("phh2o", 67),
      layer("soc", 313),
      layer("nitrogen", 263, 100),
      layer("clay", 301),
      layer("sand", 393),
      layer("silt", 306),
    ],
  }, 11.4986, 77.2456);

  assert.equal(soil.ph, 6.7);
  assert.equal(soil.organicCarbon, 31.3);
  assert.equal(soil.nitrogen, 2.63);
  assert.equal(soil.clay, 30.1);
  assert.equal(soil.sand, 39.3);
  assert.equal(soil.silt, 30.6);
  assert.equal(soil.available, true);
});

test("ignores SoilGrids nodata sentinels and invalid values", () => {
  const soil = parseSoilModel({
    layers: [
      layer("phh2o", -9999),
      layer("soc", "not-a-number"),
      layer("nitrogen", 120, 100),
      layer("clay", 1200),
    ],
  }, 11.4986, 77.2456);

  assert.equal(soil.ph, null);
  assert.equal(soil.organicCarbon, null);
  assert.equal(soil.nitrogen, 1.2);
  assert.equal(soil.clay, null);
  assert.equal(soil.available, true);
});

test("marks a model point unavailable when no usable values exist", () => {
  const soil = parseSoilModel({
    layers: [layer("phh2o", 150)],
  }, 11.4986, 77.2456);

  assert.equal(soil.available, false);
  assert.equal(soil.ph, null);
});
