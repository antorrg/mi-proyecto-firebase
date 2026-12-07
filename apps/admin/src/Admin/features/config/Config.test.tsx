// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Config from './Config';

describe('Config Component (Logs y Mensajes sin API)', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra únicamente Logs y Mensajes (sin Clientes ni API Keys) y permite alternar', async () => {
    render(
      <MemoryRouter initialEntries={['/admin?tab=config']}>
        <Config />
      </MemoryRouter>
    );

    expect(screen.getByText('📋 Registros (Logs)')).not.toBeNull();
    expect(screen.getByText('✉️ Mensajes')).not.toBeNull();
    expect(screen.queryByText(/Clientes/i)).toBeNull();
    expect(screen.queryByText(/API Keys/i)).toBeNull();

    await waitFor(() => {
      expect(screen.getByText('Registros del Sistema (Logs)')).not.toBeNull();
    });

    fireEvent.click(screen.getByText('✉️ Mensajes'));

    await waitFor(() => {
      expect(screen.getByText('Mensajes de Contacto')).not.toBeNull();
    });
  });
});
