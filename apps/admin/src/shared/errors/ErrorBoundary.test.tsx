// @vitest-environment jsdom
import React, { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ErrorBoundary } from './ErrorBoundary';

const ProblemChild: React.FC<{ shouldThrow?: boolean }> = ({ shouldThrow = false }) => {
  if (shouldThrow) {
    throw new Error('Test rendering crash error');
  }
  return <div>Componente renderizado correctamente</div>;
};

describe('ErrorBoundary Component (Admin)', () => {
  afterEach(() => {
    cleanup();
  });

  it('debería renderizar sus hijos cuando no hay errores', () => {
    render(
      <ErrorBoundary>
        <ProblemChild shouldThrow={false} />
      </ErrorBoundary>
    );
    expect(screen.getByText('Componente renderizado correctamente')).not.toBeNull();
  });

  it('debería capturar el error y permitir restablecer con Reintentar', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const ResettableParent = () => {
      const [shouldThrow, setShouldThrow] = useState(true);
      return (
        <div>
          <button onClick={() => setShouldThrow(false)}>Fix Component</button>
          <ErrorBoundary>
            <ProblemChild shouldThrow={shouldThrow} />
          </ErrorBoundary>
        </div>
      );
    };

    render(<ResettableParent />);
    expect(screen.getByText('Ocurrió un inconveniente')).not.toBeNull();

    fireEvent.click(screen.getByText('Fix Component'));
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(screen.getByText('Componente renderizado correctamente')).not.toBeNull();

    consoleErrorSpy.mockRestore();
  });
});
