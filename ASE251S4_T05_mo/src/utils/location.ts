export interface GpsReading {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAt: string;
  source: 'GPS Satelital' | 'Punto de Referencia Fundo';
}

const DEFAULT_FARM_COORDS = {
  latitude: -13.07642,
  longitude: -76.38518,
  accuracyMeters: 12,
};

interface GeolocationPositionLike {
  coords: {
    latitude: number;
    longitude: number;
    accuracy?: number | null;
  };
}

interface GeolocationLike {
  getCurrentPosition: (
    success: (pos: GeolocationPositionLike) => void,
    error?: () => void,
    options?: { enableHighAccuracy?: boolean; timeout?: number; maximumAge?: number },
  ) => void;
}

export function captureCurrentGps(): Promise<GpsReading> {
  const capturedAt = new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const nav = globalThis.navigator as { geolocation?: GeolocationLike } | undefined;
  if (!nav?.geolocation) {
    return Promise.resolve({
      ...DEFAULT_FARM_COORDS,
      capturedAt,
      source: 'Punto de Referencia Fundo',
    });
  }

  return new Promise((resolve) => {
    nav.geolocation?.getCurrentPosition(
      (position) => {
        resolve({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round(position.coords.accuracy ?? 15),
          capturedAt,
          source: 'GPS Satelital',
        });
      },
      () => {
        resolve({
          ...DEFAULT_FARM_COORDS,
          capturedAt,
          source: 'Punto de Referencia Fundo',
        });
      },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 10000 },
    );
  });
}

export function formatGpsStamp(reading: GpsReading, plotName?: string): string {
  const plotSuffix = plotName ? ` · ${plotName}` : '';
  return `[GPS ${reading.latitude.toFixed(5)}, ${reading.longitude.toFixed(5)} ±${reading.accuracyMeters}m${plotSuffix}]`;
}

/** Extracts embedded coordinates like "-13.07642, -76.38518" from a location or diagnosis text if present. */
export function extractCoordinatesFromText(raw?: string | null): { latitude: number; longitude: number } | null {
  if (!raw) return null;
  const match = raw.match(/(-?\d{1,2}\.\d{3,8})\s*,\s*(-?\d{1,3}\.\d{3,8})/);
  if (!match) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}
