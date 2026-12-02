import { APP_CONFIG } from './config';

export const BASE_URL: string = APP_CONFIG.apiBaseUrl;

export const ANALYTICS_URL: string = APP_CONFIG.analyticsUrl;

export const API_TIMEOUT_MS: number = APP_CONFIG.requestTimeoutMs;

export const API_CONFIG = {
  baseUrl: BASE_URL,
  analyticsUrl: ANALYTICS_URL,
  timeoutMs: API_TIMEOUT_MS,
} as const;
