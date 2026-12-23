function getModelValue(layer, maximum = Number.POSITIVE_INFINITY) {
  const rawValue = layer?.depths?.[0]?.values?.mean;
  if (rawValue === null || rawValue === undefined) return null;

  const value = Number(rawValue);
  const divisor = Number(layer.unit_measure?.d_factor ?? 1);
  if (!Number.isFinite(value) || value < 0 || !Number.isFinite(divisor) || divisor <= 0) return null;

  const normalizedValue = value / divisor;
  return normalizedValue <= maximum ? normalizedValue : null;
}

export function parseSoilModel(properties, latitude, longitude) {
  const layers = Array.isArray(properties?.layers) ? properties.layers : [];
  const findLayer = (name) => layers.find((layer) => layer.name === name);
  const ph = getModelValue(findLayer("phh2o"), 14);
  const organicCarbon = getModelValue(findLayer("soc"));
  const nitrogen = getModelValue(findLayer("nitrogen"));
  const clay = getModelValue(findLayer("clay"), 100);
  const sand = getModelValue(findLayer("sand"), 100);
  const silt = getModelValue(findLayer("silt"), 100);

  return {
    ph,
    organicCarbon,
    nitrogen,
    clay,
    sand,
    silt,
    sampleLatitude: latitude,
    sampleLongitude: longitude,
    available: [ph, organicCarbon, nitrogen, clay, sand, silt]
      .some((item) => item !== null && Number.isFinite(item)),
  };
}
