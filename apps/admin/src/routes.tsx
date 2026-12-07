import { createBrowserRouter, Navigate } from 'react-router';
import Login from './publicView/Login';
import RouteErrorBoundary from './shared/errors/RouteErrorBoundary';
import { ProtectedRoute } from './Auth/guards/ProtectedRoute';
import { PublicOnlyRoute } from './Auth/guards/PublicOnlyRoute';
import { adminRouter } from './Admin/admin.routes';

export const router = createBrowserRouter([
  // 1. Página principal: Landing + Formulario de Login
  {
    path: '/',
    element: (
      <PublicOnlyRoute>
        <Login />
      </PublicOnlyRoute>
    ),
    errorElement: <RouteErrorBoundary />,
  },
  // Compatibilidad con /login -> redirige a /
  {
    path: '/login',
    element: <Navigate to="/" replace />,
  },
  // 2. Sección privada protegida modular
  {
    element: <ProtectedRoute />,
    errorElement: <RouteErrorBoundary />,
    children: adminRouter,
  },
  // 3. Fallback: cualquier otra ruta redirige a /admin (si no autenticado, el guard lo manda a /)
  {
    path: '*',
    element: <Navigate to="/admin" replace />,
  },
]);
