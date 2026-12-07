import { useEffect, useRef } from 'react'

type ItemTextViewProps = {
  text: string
  onClose: () => void
}

const HTML_TAG_REGEX = /<[a-z][\s\S]*>/i

const ItemTextView = ({ text, onClose }: ItemTextViewProps) => {
  const cardText = text.trim() || 'No hay texto disponible'
  const isHtmlContent = HTML_TAG_REGEX.test(cardText)
  const frameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (frameRef.current && !frameRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onClose])

  return (
    <div
      className="item-text-overlay"
      role="dialog"
      aria-modal="false"
      aria-label="Detalle del producto"
    >
      <div
        ref={frameRef}
        className="item-text-frame"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="item-text-header">
          <span className="item-text-label">Detalle</span>
          <button
            type="button"
            className="item-text-close"
            onClick={onClose}
            aria-label="Cerrar detalle"
            title="Cerrar"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>
        <div className="item-text-body">
          {isHtmlContent ? (
            <div
              className="rich-text-content"
              dangerouslySetInnerHTML={{ __html: cardText }}
            />
          ) : (
            <p>{cardText}</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default ItemTextView
