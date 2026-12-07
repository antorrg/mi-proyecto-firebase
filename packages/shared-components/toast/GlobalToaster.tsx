import { useEffect, useState } from 'react';
import { toast, type ToastMessage } from './toastManager';

const ToastItem = ({
  item,
  cardClass,
  icon,
}: {
  item: ToastMessage;
  cardClass: string;
  icon: string;
}) => {
  useEffect(() => {
    if (item.autohide === false) return;
    const timer = setTimeout(() => {
      toast.remove(item.id);
    }, item.delay ?? 3000);
    return () => clearTimeout(timer);
  }, [item.id, item.delay, item.autohide]);

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className={`toast show fade shadow-sm border-0 mb-2 ${cardClass}`}
      style={{ borderRadius: '8px', minWidth: '280px', maxWidth: '360px' }}
    >
      <div className="d-flex align-items-start p-3">
        <span className="me-2 fs-6">{icon}</span>
        <div className="flex-grow-1 me-2">
          {item.title && (
            <div className="fw-bold mb-1" style={{ fontSize: '0.9rem' }}>
              {item.title}
            </div>
          )}
          <div style={{ fontSize: '0.85rem', lineHeight: '1.3' }}>{item.message}</div>
        </div>
        <button
          type="button"
          className="btn-close ms-auto"
          aria-label="Close"
          onClick={() => toast.remove(item.id)}
        />
      </div>
    </div>
  );
};

export const GlobalToaster = () => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const unsubscribe = toast.subscribe((newToasts) => {
      setToasts(newToasts);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  const getVariantStyles = (type: string) => {
    switch (type) {
      case 'success':
        return {
          cardClass: 'bg-success-subtle text-success-emphasis border-start border-4 border-success',
          icon: '✅',
        };
      case 'danger':
        return {
          cardClass: 'bg-danger-subtle text-danger-emphasis border-start border-4 border-danger',
          icon: '❌',
        };
      case 'warning':
        return {
          cardClass: 'bg-warning-subtle text-warning-emphasis border-start border-4 border-warning',
          icon: '⚠️',
        };
      case 'info':
      default:
        return {
          cardClass: 'bg-info-subtle text-info-emphasis border-start border-4 border-info',
          icon: 'ℹ️',
        };
    }
  };

  return (
    <div
      className="toast-container top-0 end-0 p-3"
      style={{ zIndex: 1050, position: 'fixed' }}
    >
      {toasts.map((t) => {
        const { cardClass, icon } = getVariantStyles(t.color);
        return <ToastItem key={t.id} item={t} cardClass={cardClass} icon={icon} />;
      })}
    </div>
  );
};
