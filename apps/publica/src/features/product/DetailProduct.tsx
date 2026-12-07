import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { IProduct, Item } from '@mi-app/types'
import { getProductById } from '../../api/product.api'
import { usePageMeta } from '../../shared/usePageMeta'
import ItemTextView from './ItemTextView'
import './itemTextOverlay.css'

const HTML_TAG_REGEX = /<[a-z][\s\S]*>/i

function getPlainPreviewText(rawText: string): string {
  if (!rawText) return ''
  if (!HTML_TAG_REGEX.test(rawText)) return rawText
  return rawText
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

type ZoomedImageState = {
  src: string
  alt: string
}

type ProductItemCardProps = {
  item: Item
  productTitle: string
  isOpen: boolean
  onOpenText: () => void
  onCloseText: () => void
  onZoomImage: (img: ZoomedImageState) => void
}

const ProductItemCard = ({
  item,
  productTitle,
  isOpen,
  onOpenText,
  onCloseText,
  onZoomImage
}: ProductItemCardProps) => {
  const textRef = useRef<HTMLParagraphElement>(null)
  const [isTruncated, setIsTruncated] = useState(false)

  const previewText = getPlainPreviewText(item.text)
  const hasMultilineOrRichText =
    HTML_TAG_REGEX.test(item.text) || item.text.includes('\n')

  useEffect(() => {
    const el = textRef.current
    if (!el) return

    const checkOverflow = () => {
      setIsTruncated(
        el.scrollWidth > el.clientWidth + 1 ||
        el.scrollHeight > el.clientHeight + 1
      )
    }

    checkOverflow()

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(checkOverflow)
      observer.observe(el)
      return () => observer.disconnect()
    }

    window.addEventListener('resize', checkOverflow)
    return () => window.removeEventListener('resize', checkOverflow)
  }, [previewText])

  const showMoreButton = (isTruncated || hasMultilineOrRichText) && Boolean(item.text?.trim())

  return (
    <div className="col mt-2 mb-4">
      <div className="card shadow-sm h-100 position-relative overflow-hidden">
        <div className="overflow-hidden">
          <img
            className="card-img-top detail-item-zoomable"
            src={item.picture}
            alt={`Vista de ${productTitle}`}
            onClick={() =>
              item.picture &&
              onZoomImage({ src: item.picture, alt: `Vista de ${productTitle}` })
            }
          />
        </div>
        <div className="card-body d-flex flex-column">
          <p ref={textRef} className="card-text flex-grow-1 text-truncate mb-0">
            {previewText}
          </p>
          {showMoreButton && (
            <div className="d-flex justify-content-between align-items-center mt-3">
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  onClick={onOpenText}
                >
                  Ver más
                </button>
              </div>
            </div>
          )}
        </div>
        {isOpen && (
          <ItemTextView
            text={item.text ?? ''}
            onClose={onCloseText}
          />
        )}
      </div>
    </div>
  )
}

const DetailProduct = () => {
  const { id } = useParams<{ id: string }>()
  const [info, setInfo] = useState<IProduct | null>(null)
  const [zoomedImg, setZoomedImg] = useState<ZoomedImageState | null>(null)
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)

  const handleCloseText = useCallback(() => setSelectedItemId(null), [])

  usePageMeta(
    info ? `${info.title} | Antorrg` : undefined,
    info?.metaDescription || info?.shortDescription
  )

  useEffect(() => {
    if (id) {
      getProductById(id).then((data) => setInfo(data))
    }
  }, [id])

  useEffect(() => {
    if (!zoomedImg) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomedImg(null)
    }

    document.addEventListener('keydown', handleEscape)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', handleEscape)
    }
  }, [zoomedImg])

  if (!info) {
    return (
      <main className="py-5 container text-center">
        <p className="lead">Cargando producto...</p>
      </main>
    )
  }

  return (
    <main>
      <section className="py-5 container backgroundElements">
        <Link
          className="btn btn-md btn-outline-secondary rounded-pill mt-3 mb-3 align-items-start"
          to="/detalles"
        >
          <i className="bi-svg bi-arrow-left fs-4 me-3"></i>Volver
        </Link>
        <div className="text-center mt-0">
          <div className="row py-lg-5">
            <div className="col-lg-8 col-md-10 mx-auto">
              <h1 className="fw-light">{info.title}</h1>
              <img
                className="img-fluid mb-3 rounded detail-hero-zoomable"
                src={info.picture}
                alt={info.title}
                onClick={() =>
                  info.picture && setZoomedImg({ src: info.picture, alt: info.title })
                }
              />
              <p className="lead text-muted">{info.description}</p>
              <p>
                {info.isActive && info.url ? (
                  <a
                    className="btn btn-sm btn-primary my-2 me-2"
                    href={info.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ir al sitio web<i className="bi-svg bi-arrow-right fs-4 ms-1"></i>
                  </a>
                ) : (
                  <Link
                    className="btn btn-sm btn-primary my-2 me-2"
                    to={`/videos/${info.id}`}
                  >
                    Ver video<i className="bi-svg bi-arrow-right fs-4 ms-1"></i>
                  </Link>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="album py-5">
        <div className="container backgroundElements">
          <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 g-3">
            {info.items
              ?.filter((item) => item.enabled)
              .map((item) => (
                <ProductItemCard
                  key={item.id}
                  item={item}
                  productTitle={info.title}
                  isOpen={selectedItemId === item.id}
                  onOpenText={() => setSelectedItemId(item.id)}
                  onCloseText={handleCloseText}
                  onZoomImage={setZoomedImg}
                />
              ))}
          </div>
        </div>
      </div>

      {/* Lightbox / Overlay para imágenes ampliadas */}
      {zoomedImg && (
        <div
          className="detail-zoom-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Imagen ampliada: ${zoomedImg.alt}`}
          onClick={() => setZoomedImg(null)}
        >
          <button
            type="button"
            className="detail-zoom-close"
            onClick={() => setZoomedImg(null)}
            aria-label="Cerrar imagen ampliada"
            title="Cerrar"
          >
            <svg
              width="18"
              height="18"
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
          <img
            className="detail-zoom-img"
            src={zoomedImg.src}
            alt={zoomedImg.alt}
          />
        </div>
      )}
    </main>
  )
}

export default DetailProduct
