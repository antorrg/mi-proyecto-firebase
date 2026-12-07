import { useState, useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { GlobalToaster } from '@mi-app/components';
import { router } from './routes';
import { AuthProvider } from './Auth/AuthContext/AuthContext';
import { ErrorBoundary } from './shared/errors/ErrorBoundary';

function App() {
  const [theme, setTheme] = useState<string>(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) return savedTheme;
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  return (
    <ErrorBoundary>
      <AuthProvider>
        <div className={`app ${theme}-mode`}>
          <GlobalToaster />
          <button
            type="button"
            onClick={toggleTheme}
            className="btn btn-sm btn-outline-secondary position-fixed bottom-0 end-0 m-3 rounded-circle shadow"
            style={{ zIndex: 1040, width: '40px', height: '40px' }}
            title={theme === 'light' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            aria-label="Cambiar tema"
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
          <RouterProvider router={router} />
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
