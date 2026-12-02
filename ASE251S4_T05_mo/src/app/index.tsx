import { Redirect } from 'expo-router';
import { LoadingSpinner } from '../components/ui';
import { useAuthStore } from '../store';

export default function IndexScreen() {
  const { session, isHydrating } = useAuthStore();

  if (isHydrating) {
    return <LoadingSpinner />;
  }

  return <Redirect href={session ? '/(tabs)' : '/(auth)/login'} />;
}
