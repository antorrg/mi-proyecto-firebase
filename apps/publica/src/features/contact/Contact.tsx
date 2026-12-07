import { ConfirmModal, FailModal, Loader, Modal, SuccessModal } from '@mi-app/components'
import { useSendEmail } from './useSendEmail'
import { usePageMeta } from '../../shared/usePageMeta'

const WHATSAPP_URI = import.meta.env.VITE_WHATSAPP_URI || 'https://wa.me/'

const Contact = () => {
  usePageMeta(
    'Contacto | Antorrg',
    'Ponte en contacto con Antorrg para consultas sobre desarrollo web, aplicaciones a medida y servicios en Node.js.'
  )
  const {
    form,
    errors,
    touched,
    isSubmitting,
    isFormValid,
    showConfirmSend,
    setShowConfirmSend,
    showConfirmCancel,
    setShowConfirmCancel,
    showSuccessModal,
    showFailModal,
    setShowFailModal,
    failMessage,
    handleChange,
    handleSubmit,
    handleConfirmSend,
    handleCancelClick,
    handleConfirmCancel,
    handleSuccessAccept
  } = useSendEmail()

  return (
    <main>
      <div className="backgroundPages" style={{ minHeight: '100vh' }}>
        <div className="coverBackPages">
          <div className="container-sm modal-content textFormPagesContainer backgroundFormColor rounded-2 shadow">
            <div className="container mt-4">
              <h1>Contacto:</h1>
              <form id="sendEmail" onSubmit={handleSubmit} noValidate>
                {/* Honeypot anti-spam (invisible para usuarios reales) */}
                <div
                  style={{
                    position: 'absolute',
                    left: '-9999px',
                    width: '1px',
                    height: '1px',
                    overflow: 'hidden'
                  }}
                  aria-hidden="true"
                >
                  <label htmlFor="website">Sitio web (opcional):</label>
                  <input
                    type="text"
                    id="website"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={form.website ?? ''}
                    onChange={handleChange}
                  />
                </div>
                <div className="row">
                  <div className="col-md-12 mb-3">
                    <label className="form-label" htmlFor="email">
                      Su email:
                    </label>
                    <input
                      className="form-control"
                      type="email"
                      id="email"
                      name="email"
                      placeholder="Su email..."
                      required
                      value={form.email}
                      onChange={handleChange}
                    />
                    <p id="errorEmail" className="error text-danger">
                      {touched.email ? errors.email : ''}
                    </p>
                  </div>
                  <div className="col-md-12">
                    <label className="form-label" htmlFor="issue">
                      Asunto:
                    </label>
                    <input
                      className="form-control"
                      name="issue"
                      id="issue"
                      type="text"
                      placeholder="Asunto..."
                      required
                      value={form.issue}
                      onChange={handleChange}
                    />
                    <p id="errorIssue" className="error text-danger">
                      {touched.issue ? errors.issue : ''}
                    </p>
                  </div>
                  <div className="col-md-12">
                    <label className="form-label" htmlFor="message">
                      Mensaje:
                    </label>
                    <textarea
                      className="form-control"
                      name="message"
                      id="message"
                      placeholder="Su mensaje..."
                      required
                      value={form.message}
                      onChange={handleChange}
                    ></textarea>
                    <p id="errorMessage" className="error text-danger">
                      {touched.message ? errors.message : ''}
                    </p>
                  </div>
                </div>
                <div className="d-flex flex-row justify-content-between align-items-center">
                  <button
                    className="btn btn-sm btn-primary"
                    id="submitButton"
                    type="submit"
                    disabled={!isFormValid || isSubmitting}
                  >
                    {isSubmitting ? 'Enviando...' : 'Enviar'}
                  </button>
                  <button
                    className="btn btn-sm btn-outline-secondary mt-3 me-3 mb-4"
                    id="cancelButton"
                    type="button"
                    onClick={handleCancelClick}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
              <a
                className="btn btn-sm btn-outline-success mt-3 me-3 mb-4 mx-auto w-15"
                href={WHATSAPP_URI}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contactar por WhatsApp"
                title="Contactar por WhatsApp"
              >
                <i className="bi-svg bi-whatsapp" aria-hidden="true"></i>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de confirmación antes de enviar */}
      <ConfirmModal
        isOpen={showConfirmSend}
        title="¿Enviar mensaje?"
        message="¿Estás seguro de que deseas enviar esta consulta?"
        confirmText="Sí, enviar"
        cancelText="Revisar"
        onConfirm={handleConfirmSend}
        onCancel={() => setShowConfirmSend(false)}
      />

      {/* Modal con Loader exclusivo para el envío en Contact */}
      <Modal isOpen={isSubmitting} onClose={() => {}}>
        <div className="py-3">
          <Loader fullScreen={false} scale={0.5} text="Enviando mensaje..." />
        </div>
      </Modal>

      {/* Modal de confirmación al cancelar si hay datos escritos */}
      <ConfirmModal
        isOpen={showConfirmCancel}
        title="¿Cancelar mensaje?"
        message="Perderás los datos ingresados en el formulario. ¿Deseas salir?"
        confirmText="Sí, cancelar"
        cancelText="Seguir escribiendo"
        onConfirm={handleConfirmCancel}
        onCancel={() => setShowConfirmCancel(false)}
      />

      {/* Modal de éxito al enviar */}
      <SuccessModal
        isOpen={showSuccessModal}
        title="¡Mensaje enviado!"
        message="Gracias por contactarte. Te responderé a la brevedad."
        onAccept={handleSuccessAccept}
      />

      {/* Modal de fallo si ocurre un error */}
      <FailModal
        isOpen={showFailModal}
        title="Error al enviar"
        message={failMessage}
        onAccept={() => setShowFailModal(false)}
      />
    </main>
  )
}

export default Contact
