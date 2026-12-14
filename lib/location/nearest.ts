// Works out which Caribbean country a phone or laptop is in from its GPS position,
// without sending the position anywhere. Each country has a few reference points
// (capitals, main towns, outlying islands); the nearest one wins if it's close enough.
// Pure, so it runs in the browser and in tests.

/** [lat, lng] pairs per country code. More points for big or spread-out countries. */
const POINTS: Record<string, [number, number][]> = {
  AI: [[18.22, -63.05]],
  AG: [[17.07, -61.8], [17.63, -61.79]],
  AW: [[12.52, -69.97], [12.6, -70.04]],
  BS: [
    [25.05, -77.35], [26.65, -78.5], [26.5, -77.1], [25.2, -76.2], [23.6, -75.9], [24.4, -77.9],
    [23.2, -75.1], [21.0, -73.4], [24.4, -75.5], [22.4, -74.0], [25.73, -79.27], [22.9, -74.3],
  ],
  BB: [[13.17, -59.55]],
  BZ: [[17.5, -88.2], [17.25, -88.77], [18.08, -88.56], [17.16, -89.07], [16.97, -88.22], [16.1, -88.8], [17.92, -87.96]],
  BQ: [[12.15, -68.27], [17.63, -63.24], [17.49, -62.98]],
  VG: [[18.43, -64.62], [18.48, -64.4], [18.73, -64.33], [18.45, -64.75]],
  KY: [[19.31, -81.25], [19.7, -79.82], [19.68, -80.05]],
  CU: [
    [23.11, -82.37], [22.42, -83.7], [23.04, -81.58], [22.4, -79.97], [21.38, -77.92], [20.89, -76.26],
    [20.02, -75.82], [22.15, -80.44], [21.84, -78.76], [20.96, -76.95], [20.14, -75.21], [20.38, -76.64],
    [21.75, -82.85], [21.93, -79.44],
  ],
  CW: [[12.17, -68.99], [12.3, -69.15]],
  DM: [[15.41, -61.37]],
  DO: [
    [18.48, -69.9], [19.45, -70.7], [19.8, -70.69], [18.58, -68.4], [18.43, -68.97], [18.21, -71.1],
    [18.8, -71.23], [19.2, -69.34], [19.85, -71.65], [19.0, -70.4],
  ],
  GD: [[12.12, -61.68], [12.48, -61.45]],
  GP: [[16.24, -61.53], [16.0, -61.73], [16.3, -61.4], [15.93, -61.27], [16.32, -61.07]],
  GY: [
    [6.8, -58.16], [6.0, -58.3], [6.25, -57.52], [3.38, -59.8], [6.4, -58.62], [8.2, -59.78],
    [4.67, -58.67], [2.48, -59.32], [5.27, -59.15], [5.17, -59.48], [7.3, -58.5], [1.9, -58.6],
  ],
  HT: [
    [18.54, -72.34], [19.76, -72.2], [19.45, -72.69], [18.2, -73.75], [18.23, -72.53], [18.65, -74.12],
    [19.15, -72.01], [19.94, -72.83], [19.66, -71.84], [18.85, -73.05],
  ],
  JM: [[17.97, -76.79], [18.47, -77.92], [18.41, -77.1], [18.04, -77.5], [18.27, -78.35], [18.18, -76.45], [18.03, -77.85]],
  MQ: [[14.6, -61.07], [14.75, -61.0], [14.45, -60.9]],
  MS: [[16.74, -62.19]],
  PR: [
    [18.47, -66.1], [18.01, -66.61], [18.2, -67.14], [18.47, -66.72], [18.15, -65.83], [18.23, -66.04],
    [18.12, -65.44], [18.31, -65.3], [18.27, -66.7],
  ],
  BL: [[17.9, -62.83]],
  KN: [[17.3, -62.72], [17.15, -62.58]],
  LC: [[13.9, -60.97]],
  MF: [[18.07, -63.06]],
  VC: [[13.25, -61.2], [13.0, -61.24], [12.6, -61.43]],
  SX: [[18.03, -63.05]],
  SR: [
    [5.85, -55.2], [5.95, -56.98], [5.62, -54.4], [4.75, -55.17], [5.5, -54.05], [5.2, -57.2],
    [3.9, -55.9], [2.5, -55.6], [3.3, -56.9], [4.0, -54.5],
  ],
  TT: [
    [10.66, -61.51], [10.28, -61.46], [10.64, -61.28], [10.59, -61.13], [10.17, -61.68], [10.29, -61.0],
    [11.18, -60.74], [11.3, -60.55], [10.52, -61.41], [10.82, -60.95],
  ],
  TC: [[21.78, -72.27], [21.47, -71.14], [21.8, -71.8]],
  VI: [[18.34, -64.93], [18.33, -64.74], [17.73, -64.75]],
};

/**
 * How far from the nearest reference point still counts as "in" that country. Big enough
 * for the interior of Guyana and Suriname and the outer Bahamas; places just off the
 * region (South Florida, the Venezuelan coast) can still match a neighbour.
 */
export const MAX_DISTANCE_KM = 150;

/** Great-circle distance in km. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The country code for a position, or null when it isn't in (or near) a Caribbean country. */
export function countryFromCoords(lat: number, lng: number): string | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  let best: { code: string; km: number } | null = null;
  for (const [code, points] of Object.entries(POINTS)) {
    for (const p of points) {
      const km = distanceKm([lat, lng], p);
      if (!best || km < best.km) best = { code, km };
    }
  }
  return best && best.km <= MAX_DISTANCE_KM ? best.code : null;
}
