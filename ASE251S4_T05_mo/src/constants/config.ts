import Constants from 'expo-constants';

interface ExpoExtraConfig {
  apiUrl?: string;
  analyticsUrl?: string;
}

const extraConfig = (Constants.expoConfig?.extra ?? {}) as ExpoExtraConfig;

/**
 * Runtime configuration of the app: the single place where environment variables
 * (`EXPO_PUBLIC_*`), the Expo `extra` block of `app.json` and the default values are resolved.
 * Resolution order: environment variable -> `app.json` extra -> local default.
 */
export const APP_CONFIG = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_URL ?? extraConfig.apiUrl ?? 'http://localhost:8081/api',
  analyticsUrl:
    process.env.EXPO_PUBLIC_ANALYTICS_URL ??
    extraConfig.analyticsUrl ??
    'http://localhost:5000/api/v1/analytics',
  requestTimeoutMs: 15_000,
} as const;
