export const HARLEY_ORANGE = "#FF6B00";
export const PULSE_MS = 1200;
export const LABEL_MS = 4800;
export const MUTE_STORAGE_KEY = "harley-globe-muted";

export const MILWAUKEE_VIEW = {
  lat: 36.2,
  lng: -87.91,
  altitude: 2.08,
} as const;

export const CAMERA_HOME_DRIFT_DEG = 28;
export const CAMERA_HOME_CHECK_MS = 8000;
export const CAMERA_HOME_RETURN_MS = 5000;
export const AUTO_ROTATE_SPEED = 0.22;

export function cityFromLocation(location: string): string {
  const trimmed = location.trim();
  if (!trimmed) {
    return "";
  }

  const [city] = trimmed.split(",");
  return city?.trim() || trimmed;
}

export function arrivalLabelCity(location: string): string {
  return cityFromLocation(location);
}

export function longitudeDeltaDegrees(fromLng: number, toLng: number): number {
  const delta = Math.abs(fromLng - toLng) % 360;
  return delta > 180 ? 360 - delta : delta;
}

export function shouldReturnCameraHome(
  currentLng: number,
  homeLng: number = MILWAUKEE_VIEW.lng,
  maxDriftDeg: number = CAMERA_HOME_DRIFT_DEG,
): boolean {
  return longitudeDeltaDegrees(currentLng, homeLng) > maxDriftDeg;
}
