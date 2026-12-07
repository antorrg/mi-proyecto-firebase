import { useEffect, useState } from 'react';

export type ToastAppProp = {
  title?: string | undefined;
  message?: string | undefined;
  color?: string | undefined;
  delay?: number | undefined;
  autohide?: boolean | undefined;
};

const ToastApp = ({
  title = 'Mensaje',
  message = 'Mensaje por defecto',
  color = 'info',
  delay = 3000,
  autohide = true,
}: ToastAppProp) => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!autohide) return;
    const timer = setTimeout(() => {
      setVisible(false);
    }, delay);
    return () => clearTimeout(timer);
  }, [autohide, delay]);

  if (!visible) return null;

  return (
    <div className="toast-container position-fixed top-0 end-0 p-3" style={{ zIndex: 1050 }}>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className={`toast show fade text-bg-${color}`}
      >
        <div className="toast-header">
          <strong className="me-auto">{title}</strong>
          <p className="mb-0">{message}</p>
          <button
            type="button"
            className="btn-close ms-2"
            aria-label="Close"
            onClick={() => setVisible(false)}
          />
        </div>
      </div>
    </div>
  );
};

export default ToastApp;
