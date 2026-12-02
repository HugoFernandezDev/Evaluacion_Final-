import React from 'react';
import { AuthProvider } from './app/providers';
import { AppRouter } from './app/router';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
};

export default App;
