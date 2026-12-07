// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import RouteErrorBoundary from './RouteErrorBoundary';

const CrashComponent: React.FC = () => {
  throw new Error('Simulated admin route crash error');
};

describe('RouteErrorBoundary Component (Admin)', () => {
  afterEach(() => {
    cleanup();
  });

  it('debería capturar el error de ruta y desplegar los detalles técnicos', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const router = createMemoryRouter(
      [
        {
          path: '/admin-crash',
          element: <CrashComponent />,
          errorElement: <RouteErrorBoundary />,
        },
      ],
      { initialEntries: ['/admin-crash'] }
    );

    render(<RouterProvider router={router} />);

    expect(screen.getByText('Error en la vista')).not.toBeNull();
    fireEvent.click(screen.getByText('Ver detalles técnicos ▼'));
    expect(screen.getByText('Simulated admin route crash error')).not.toBeNull();

    consoleErrorSpy.mockRestore();
  });
});
