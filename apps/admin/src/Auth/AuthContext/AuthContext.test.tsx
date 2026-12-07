// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext';
import { UserRole } from '../types';

const AuthTester = () => {
  const { user, isAuthenticated, isLoading, login, logout, hasMinRole } = useAuth();

  if (isLoading) return <div>Cargando auth...</div>;

  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? 'autenticado' : 'anonimo'}</div>
      <div data-testid="auth-email">{user?.email ?? 'none'}</div>
      <div data-testid="auth-is-admin">{hasMinRole(UserRole.ADMIN) ? 'si' : 'no'}</div>
      <button
        type="button"
        onClick={() => login({ email: 'admin@antorrg.com', password: 'Admin1234' })}
      >
        Login Mock
      </button>
      <button type="button" onClick={() => logout()}>
        Logout Mock
      </button>
    </div>
  );
};

describe('AuthContext (Mock Auth)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('inicia sin sesión, autentica con credenciales mock y cierra sesión correctamente', async () => {
    render(
      <AuthProvider>
        <AuthTester />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('anonimo');
    });

    fireEvent.click(screen.getByText('Login Mock'));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('autenticado');
      expect(screen.getByTestId('auth-email').textContent).toBe('admin@antorrg.com');
      expect(screen.getByTestId('auth-is-admin').textContent).toBe('si');
    });

    fireEvent.click(screen.getByText('Logout Mock'));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent).toBe('anonimo');
    });
  });
});
