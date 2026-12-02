import { Href, router } from 'expo-router';

/**
 * Navigates back when history is available; otherwise replaces the current
 * route with a safe fallback destination to prevent broken back stacks.
 */
export function safeGoBack(fallbackRoute: Href = '/(tabs)'): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallbackRoute);
  }
}
