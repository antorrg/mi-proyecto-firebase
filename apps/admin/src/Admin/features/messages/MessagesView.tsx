import { useState, useEffect, useCallback } from 'react';
import { Card, Badge, Button, Form, InputGroup, Row, Col } from 'react-bootstrap';
import { ConfirmModal, Loader } from '@mi-app/components';
import { useMessageStore } from './messageStore';
import { MessageDetailModal } from './MessageDetailModal';
import type { IContactMsg, MessageReadFilter } from './messageTypes';

const renderEmailStatusBadge = (status?: IContactMsg['emailStatus']) => {
  switch (status) {
    case 'sent':
      return (
        <Badge bg="info" text="dark" title="Notificación enviada por correo">
          📧 Enviado
        </Badge>
      );
    case 'failed':
      return (
        <Badge bg="danger" title="Falló el envío del correo en segundo plano">
          ⚠️ Falló envío
        </Badge>
      );
    default:
      return (
        <Badge bg="secondary" title="Pendiente de envío por Cloud Functions">
          ⏳ Pendiente
        </Badge>
      );
  }
};

export const MessagesView = () => {
  const { messages, pageInfo, isLoading, fetchMessages, toggleRead, deleteMessage } =
    useMessageStore();

  const [page, setPage] = useState(1);
  const [readFilter, setReadFilter] = useState<MessageReadFilter>('unread');
  const [search, setSearch] = useState('');

  const [selectedMessage, setSelectedMessage] = useState<IContactMsg | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);

  const loadData = useCallback(() => {
    fetchMessages(page, 9, readFilter, search);
  }, [page, readFilter, search, fetchMessages]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleFilterChange = (nextFilter: MessageReadFilter) => {
    setReadFilter(nextFilter);
    setPage(1);
  };

  const handleToggleRead = async (msg: IContactMsg) => {
    await toggleRead(msg.id, !msg.read);
    loadData();
  };

  const handleOpenDetail = async (msg: IContactMsg) => {
    setSelectedMessage(msg);
  };

  const handleConfirmDelete = async () => {
    if (!messageToDelete) return;
    const id = messageToDelete;
    setMessageToDelete(null);
    await deleteMessage(id);
    loadData();
  };

  const totalPages = pageInfo?.totalPages || 1;

  return (
    <section className="container-fluid py-2 mb-3">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-2">
        <div>
          <h4 className="fw-semibold mb-1">Mensajes de Contacto</h4>
          <p className="text-body-secondary small mb-0">
            Consultas enviadas desde el formulario de contacto del sitio público.
          </p>
        </div>

        <Button
          variant="outline-primary"
          size="sm"
          className="align-self-end align-self-md-center d-flex align-items-center gap-1"
          onClick={loadData}
          disabled={isLoading}
        >
          <span>🔄</span> Actualizar
        </Button>
      </div>

      {/* Barra de Filtros */}
      <Card className="border border-secondary-subtle shadow-sm bg-body mb-4 p-3 rounded-3">
        <Row className="g-3 align-items-center">
          <Col xs={12} lg={6} className="d-flex align-items-center gap-2">
            <span className="small fw-bold text-secondary text-nowrap">Estado:</span>
            <div className="btn-group btn-group-sm bg-body-tertiary rounded-pill p-1 shadow-sm w-100">
              <button
                type="button"
                className={`btn rounded-pill px-3 fw-semibold ${
                  readFilter === 'unread'
                    ? 'btn-warning text-dark shadow-sm'
                    : 'btn-light text-secondary border-0 bg-transparent'
                }`}
                onClick={() => handleFilterChange('unread')}
              >
                📩 No leídos
              </button>
              <button
                type="button"
                className={`btn rounded-pill px-3 fw-semibold ${
                  readFilter === 'read'
                    ? 'btn-success text-white shadow-sm'
                    : 'btn-light text-secondary border-0 bg-transparent'
                }`}
                onClick={() => handleFilterChange('read')}
              >
                ✅ Leídos
              </button>
              <button
                type="button"
                className={`btn rounded-pill px-3 fw-semibold ${
                  readFilter === 'all'
                    ? 'btn-primary text-white shadow-sm'
                    : 'btn-light text-secondary border-0 bg-transparent'
                }`}
                onClick={() => handleFilterChange('all')}
              >
                📋 Todos
              </button>
            </div>
          </Col>

          <Col xs={12} lg={6}>
            <InputGroup size="sm">
              <InputGroup.Text>🔍</InputGroup.Text>
              <Form.Control
                placeholder="Buscar por email, asunto o contenido..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
              {search && (
                <Button variant="outline-secondary" onClick={() => setSearch('')}>
                  ✕
                </Button>
              )}
            </InputGroup>
          </Col>
        </Row>
      </Card>

      {isLoading ? (
        <div className="py-5">
          <Loader fullScreen={false} scale={0.7} text="Cargando mensajes..." />
        </div>
      ) : (
        <>
          <Row className="g-3">
            {messages.length === 0 ? (
              <Col xs={12} className="text-center py-5">
                <div className="p-4 bg-body-tertiary rounded-4 border border-secondary-subtle">
                  <div className="fs-1 mb-2">✉️</div>
                  <p className="text-muted fs-6 mb-0">
                    {readFilter === 'unread'
                      ? 'No hay mensajes pendientes por leer.'
                      : 'No se encontraron mensajes con los filtros seleccionados.'}
                  </p>
                </div>
              </Col>
            ) : (
              messages.map((msg) => (
                <Col key={msg.id} xs={12} md={6} lg={4}>
                  <Card
                    className="h-100 shadow-sm border border-secondary-subtle bg-body"
                    style={{ borderRadius: '0.75rem' }}
                  >
                    <Card.Header className="bg-transparent d-flex justify-content-between align-items-center gap-1 border-0 pt-3 px-3">
                      <span className="small text-body-secondary text-truncate" style={{ maxWidth: '52%' }} title={msg.email}>
                        {msg.email}
                      </span>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        {renderEmailStatusBadge(msg.emailStatus)}
                        <Badge
                          bg={msg.read ? 'success' : 'warning'}
                          text={msg.read ? undefined : 'dark'}
                        >
                          {msg.read ? 'Leído' : 'Nuevo'}
                        </Badge>
                      </div>
                    </Card.Header>

                    <Card.Body className="px-3 py-2">
                      <h5 className="h6 fw-bold text-body-emphasis mb-2 text-truncate" title={msg.issue}>
                        {msg.issue}
                      </h5>
                      <p
                        className="card-text text-body-secondary mb-2"
                        style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          fontSize: '0.9rem',
                          lineHeight: 1.5,
                        }}
                      >
                        {msg.message}
                      </p>
                      <small className="text-muted">
                        {new Date(msg.createdAt).toLocaleString()}
                      </small>
                    </Card.Body>

                    <Card.Footer className="bg-transparent border-0 d-flex justify-content-between align-items-center pb-3 px-3">
                      <Button
                        variant="outline-info"
                        size="sm"
                        onClick={() => handleOpenDetail(msg)}
                      >
                        👁️ Leer
                      </Button>

                      <div className="btn-group btn-group-sm">
                        <Button
                          variant={msg.read ? 'outline-warning' : 'outline-success'}
                          size="sm"
                          onClick={() => handleToggleRead(msg)}
                        >
                          {msg.read ? 'No leído' : 'Leído'}
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => setMessageToDelete(msg.id)}
                          aria-label="Eliminar mensaje"
                        >
                          🗑️
                        </Button>
                      </div>
                    </Card.Footer>
                  </Card>
                </Col>
              ))
            )}
          </Row>

          {totalPages > 1 && (
            <div className="d-flex justify-content-center align-items-center gap-3 mt-4">
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={page <= 1 || isLoading}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
              >
                ◀ Anterior
              </Button>
              <span className="small text-muted fw-semibold">
                Página {pageInfo.currentPage || page} de {totalPages} ({pageInfo.totalElements}{' '}
                mensajes)
              </span>
              <Button
                variant="outline-secondary"
                size="sm"
                disabled={page >= totalPages || isLoading}
                onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              >
                Siguiente ▶
              </Button>
            </div>
          )}
        </>
      )}

      <MessageDetailModal
        show={!!selectedMessage}
        onHide={() => setSelectedMessage(null)}
        message={selectedMessage}
        onToggleRead={handleToggleRead}
        onDelete={(id) => setMessageToDelete(id)}
      />

      <ConfirmModal
        isOpen={!!messageToDelete}
        onConfirm={handleConfirmDelete}
        onCancel={() => setMessageToDelete(null)}
        title="Eliminar Mensaje"
        message="¿Está seguro de que desea eliminar permanentemente este mensaje de contacto? Esta acción no se puede deshacer."
        confirmText="Sí, eliminar"
        confirmVariant="btn-danger"
      />
    </section>
  );
};

export default MessagesView;
