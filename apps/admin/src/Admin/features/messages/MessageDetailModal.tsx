import { Modal, Button, Badge } from 'react-bootstrap';
import type { IContactMsg } from './messageTypes';

interface MessageDetailModalProps {
  show: boolean;
  onHide: () => void;
  message: IContactMsg | null;
  onToggleRead: (msg: IContactMsg) => void;
  onDelete: (id: string) => void;
}

export const MessageDetailModal = ({
  show,
  onHide,
  message,
  onToggleRead,
  onDelete,
}: MessageDetailModalProps) => {
  if (!message) return null;

  return (
    <Modal show={show} onHide={onHide} size="lg" centered>
      <Modal.Header closeButton className="border-secondary-subtle">
        <Modal.Title className="h5 fw-bold d-flex flex-wrap align-items-center gap-2">
          <span>✉️ {message.issue}</span>
          <Badge bg={message.read ? 'success' : 'warning'} text={message.read ? undefined : 'dark'}>
            {message.read ? 'Leído' : 'No leído'}
          </Badge>
          {message.emailStatus === 'sent' && (
            <Badge bg="info" text="dark">
              📧 Correo enviado
            </Badge>
          )}
          {message.emailStatus === 'failed' && (
            <Badge bg="danger">⚠️ Error al enviar correo</Badge>
          )}
          {(!message.emailStatus || message.emailStatus === 'pending') && (
            <Badge bg="secondary">⏳ Envío pendiente</Badge>
          )}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-4">
        <div className="p-3 bg-body-tertiary rounded-3 border border-secondary-subtle mb-3 small">
          <div className="mb-1">
            <strong className="text-body-secondary">De:</strong>{' '}
            <a href={`mailto:${message.email}`} className="text-decoration-none">
              {message.email}
            </a>
          </div>
          <div>
            <strong className="text-body-secondary">Fecha:</strong>{' '}
            <span>{new Date(message.createdAt).toLocaleString()}</span>
          </div>
          {message.sentAt && (
            <div className="mt-1">
              <strong className="text-body-secondary">Correo enviado el:</strong>{' '}
              <span>{new Date(message.sentAt).toLocaleString()}</span>
            </div>
          )}
        </div>

        {message.emailStatus === 'failed' && message.emailError && (
          <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
            <strong>Detalle del error de correo:</strong> {message.emailError}
          </div>
        )}

        <div>
          <label className="form-label text-body-secondary small fw-semibold">Mensaje:</label>
          <div
            className="p-3 bg-body-secondary rounded-3 border border-secondary-subtle text-body"
            style={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}
          >
            {message.message}
          </div>
        </div>
      </Modal.Body>

      <Modal.Footer className="d-flex flex-wrap justify-content-between gap-2 border-secondary-subtle">
        <div className="d-flex gap-2">
          <a
            href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.issue}`)}`}
            className="btn btn-sm btn-primary rounded-pill px-3"
          >
            ↩️ Responder por email
          </a>
          <Button
            variant={message.read ? 'outline-warning' : 'outline-success'}
            size="sm"
            className="rounded-pill px-3"
            onClick={() => {
              onToggleRead(message);
              onHide();
            }}
          >
            {message.read ? 'Marcar como no leído' : 'Marcar como leído'}
          </Button>
        </div>

        <div className="d-flex gap-2">
          <Button
            variant="outline-danger"
            size="sm"
            className="rounded-pill px-3"
            onClick={() => {
              onDelete(message.id);
              onHide();
            }}
          >
            🗑️ Eliminar
          </Button>
          <Button variant="outline-secondary" size="sm" className="rounded-pill px-3" onClick={onHide}>
            Cerrar
          </Button>
        </div>
      </Modal.Footer>
    </Modal>
  );
};
