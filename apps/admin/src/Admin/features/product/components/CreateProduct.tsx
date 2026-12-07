import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Form } from 'react-bootstrap';
import { ConfirmModal, Loader } from '@mi-app/components';
import { useProductStore } from '../productStore';
import SelectImages from '../../images/SelectImages/SelectImages';
import type { CreateProductDTO, CreateItemInProductDTO } from '../productTypes';
import DoubleButton from '../../../Utils/DoubleButton';
import { RichTextEditor, isRichTextEmpty } from '../../../Utils/RichTextEditor';

interface VariantDraft {
  picture: string;
  text: string;
}

const CreateProduct: React.FC = () => {
  const navigate = useNavigate();
  const { createProduct, isLoading } = useProductStore();

  const [title, setTitle] = useState('');
  const [picture, setPicture] = useState<string | null>(null);
  const [logo, setLogo] = useState<string | null>(null);
  const [showHeaderInfo, setShowHeaderInfo] = useState(false);
  const [metaDescription, setMetaDescription] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [url, setUrl] = useState('');

  const [variants, setVariants] = useState<VariantDraft[]>([{ picture: '', text: '' }]);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleGoBack = () => {
    navigate('/admin?tab=producto');
  };

  const handleAddVariant = () => {
    setVariants((prev) => [...prev, { picture: '', text: '' }]);
  };

  const handleRemoveVariant = (index: number) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleVariantPictureChange = (index: number, newPicture: string | null) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, picture: newPicture || '' } : v))
    );
  };

  const handleVariantTextChange = (index: number, newText: string) => {
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, text: newText } : v)));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) {
      newErrors.title = 'El título del producto es obligatorio.';
    }
    if (!picture) {
      newErrors.picture = 'Debes seleccionar o subir una imagen principal.';
    }
    if (!metaDescription.trim()) {
      newErrors.metaDescription = 'La meta descripción (SEO) es obligatoria.';
    }
    if (!shortDescription.trim()) {
      newErrors.shortDescription = 'La descripción breve para la portada es obligatoria.';
    }
    if (isActive && !url.trim()) {
      newErrors.url = 'Si el proyecto está en vivo, debes indicar su URL.';
    }

    variants.forEach((v, index) => {
      const hasText = !isRichTextEmpty(v.text);
      const hasPic = !!v.picture?.trim();
      if (hasPic && !hasText) {
        newErrors[`variantText_${index}`] = 'Indica un texto descriptivo para esta variante.';
      }
      if (hasText && !hasPic) {
        newErrors[`variantPicture_${index}`] = 'Indica una imagen para esta variante.';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      setConfirmModalOpen(true);
    }
  };

  const handleConfirmSubmit = async () => {
    setConfirmModalOpen(false);

    const validItems: CreateItemInProductDTO[] = variants
      .filter((v) => v.picture.trim() !== '' && !isRichTextEmpty(v.text))
      .map((v) => ({
        picture: v.picture.trim(),
        text: v.text.trim(),
      }));

    const payload: CreateProductDTO = {
      title: title.trim(),
      picture: picture || '',
      logo: logo || picture || '',
      metaDescription: metaDescription.trim(),
      shortDescription: shortDescription.trim(),
      description: description.trim(),
      isActive,
      url: isActive ? url.trim() : '',
      items: validItems,
    };

    const created = await createProduct(payload);
    if (created) {
      handleGoBack();
    }
  };

  return (
    <div className="container-fluid py-4 mb-5">
      <ConfirmModal
        isOpen={confirmModalOpen}
        title="Crear nuevo producto"
        message={`¿Estás seguro de que deseas crear el producto "${title}"?`}
        confirmText="Sí, crear producto"
        cancelText="Cancelar"
        confirmVariant="btn-primary"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmModalOpen(false)}
      />

      <div className="d-flex justify-content-between align-items-center mb-4">
        <button
          type="button"
          onClick={handleGoBack}
          className="btn btn-sm btn-outline-secondary rounded-pill d-flex align-items-center gap-2 px-3 py-2"
        >
          <span>←</span> Volver a Productos
        </button>
      </div>

      <div
        className="card shadow-sm border border-secondary-subtle bg-body p-4 p-md-5"
        style={{ borderRadius: '16px' }}
      >
        <div className="border-bottom border-secondary-subtle pb-3 mb-4">
          <h2 className="h4 fw-bold text-body-emphasis mb-1">Creación de Producto</h2>
          <p className="text-body-secondary small mb-0">
            Registra un nuevo producto o proyecto en el catálogo general del portfolio.
          </p>
        </div>

        {isLoading ? (
          <div className="py-5 d-flex justify-content-center align-items-center">
            <Loader fullScreen={false} scale={0.7} text="Guardando producto..." />
          </div>
        ) : (
          <form onSubmit={handleOpenConfirm} noValidate>
            <div className="row g-4 mb-4">
              <div className="col-lg-6">
                <div className="card h-100 p-3 bg-body-tertiary border border-secondary-subtle rounded-3">
                  <h3 className="h6 fw-bold text-body-emphasis mb-3">
                    Imagen Principal del Producto *
                  </h3>
                  <SelectImages
                    id="product-picture-select"
                    titleField="Foto o captura de pantalla principal:"
                    value={picture}
                    onChange={(val) => {
                      setPicture(val);
                      if (errors.picture) {
                        setErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.picture;
                          return copy;
                        });
                      }
                    }}
                  />
                  {errors.picture && <div className="text-danger small mt-1">{errors.picture}</div>}
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card h-100 p-3 bg-body-tertiary border border-secondary-subtle rounded-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h3 className="h6 fw-bold text-body-emphasis mb-0">
                      Logo del Producto (Opcional)
                    </h3>
                    <span className="text-body-secondary small">
                      Si no se especifica, se usará la imagen principal
                    </span>
                  </div>
                  <SelectImages
                    id="product-logo-select"
                    titleField="Logo del proyecto o marca:"
                    value={logo}
                    onChange={(val) => setLogo(val)}
                  />
                </div>
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="product-title" className="form-label fw-semibold text-body">
                Título del producto / proyecto <span className="text-danger">*</span>
              </label>
              <input
                id="product-title"
                type="text"
                className={`form-control ${errors.title ? 'is-invalid' : ''}`}
                placeholder="Ej. Sistema de Comercio Electrónico"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) {
                    setErrors((prev) => {
                      const copy = { ...prev };
                      delete copy.title;
                      return copy;
                    });
                  }
                }}
              />
              {errors.title && <div className="invalid-feedback">{errors.title}</div>}
            </div>

            <div className="mb-4">
              <label htmlFor="product-short-desc" className="form-label fw-semibold text-body">
                Descripción breve (Tarjetas / Portada) <span className="text-danger">*</span>
              </label>
              <input
                id="product-short-desc"
                type="text"
                className={`form-control ${errors.shortDescription ? 'is-invalid' : ''}`}
                placeholder="Resumen corto visible en la sección Marketing de la portada..."
                value={shortDescription}
                onChange={(e) => {
                  setShortDescription(e.target.value);
                  if (errors.shortDescription) {
                    setErrors((prev) => {
                      const copy = { ...prev };
                      delete copy.shortDescription;
                      return copy;
                    });
                  }
                }}
              />
              {errors.shortDescription && (
                <div className="invalid-feedback">{errors.shortDescription}</div>
              )}
            </div>

            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <label
                  htmlFor="product-meta-description"
                  className="form-label fw-semibold text-body mb-0"
                >
                  Meta Descripción (SEO) <span className="text-danger">*</span>
                </label>
                <button
                  type="button"
                  className="btn btn-sm btn-link text-decoration-none p-0 text-primary small"
                  onClick={() => setShowHeaderInfo((prev) => !prev)}
                >
                  {showHeaderInfo ? 'Ocultar ayuda' : '¿Para qué sirve?'}
                </button>
              </div>

              {showHeaderInfo && (
                <div className="alert alert-info py-2 px-3 small border-0 mb-2">
                  💡 Texto sintético utilizado para la etiqueta meta description (SEO) de este
                  producto.
                </div>
              )}

              <textarea
                id="product-meta-description"
                rows={2}
                className={`form-control ${errors.metaDescription ? 'is-invalid' : ''}`}
                placeholder="Breve frase o descripción para posicionamiento SEO..."
                value={metaDescription}
                onChange={(e) => {
                  setMetaDescription(e.target.value);
                  if (errors.metaDescription) {
                    setErrors((prev) => {
                      const copy = { ...prev };
                      delete copy.metaDescription;
                      return copy;
                    });
                  }
                }}
              />
              {errors.metaDescription && (
                <div className="invalid-feedback">{errors.metaDescription}</div>
              )}
            </div>

            <div className="mb-4">
              <label htmlFor="product-description" className="form-label fw-semibold text-body">
                Descripción detallada (Opcional)
              </label>
              <textarea
                id="product-description"
                rows={4}
                className="form-control"
                placeholder="Explicación completa de características, tecnologías, arquitectura y detalles del proyecto..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="card p-3 mb-4 bg-body-tertiary border border-secondary-subtle rounded-3">
              <div className="form-check form-switch mb-2">
                <Form.Check
                  type="switch"
                  id="isActiveSwitch"
                  checked={isActive}
                  label={
                    <span className="fw-semibold text-body">
                      ¿El proyecto está disponible online en producción (En vivo)?
                    </span>
                  }
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsActive(checked);
                    if (!checked) {
                      setUrl('');
                      if (errors.url) {
                        setErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.url;
                          return copy;
                        });
                      }
                    }
                  }}
                />
              </div>

              {isActive ? (
                <div className="mt-3">
                  <label htmlFor="product-url" className="form-label small fw-semibold text-body">
                    URL externa del proyecto en producción <span className="text-danger">*</span>
                  </label>
                  <input
                    id="product-url"
                    type="url"
                    className={`form-control ${errors.url ? 'is-invalid' : ''}`}
                    placeholder="https://mi-proyecto.com"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      if (errors.url) {
                        setErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.url;
                          return copy;
                        });
                      }
                    }}
                  />
                  {errors.url ? (
                    <div className="invalid-feedback">{errors.url}</div>
                  ) : (
                    <span className="text-body-secondary small d-block mt-1">
                      🔗 Los visitantes podrán acceder al proyecto en vivo a través de este enlace.
                    </span>
                  )}
                </div>
              ) : (
                <div className="alert alert-secondary py-2 px-3 small border-0 mb-0 mt-2 text-body-secondary">
                  📹 <strong>Proyecto sin despliegue online:</strong> Al no estar activo en la web,
                  se vinculará a la galería de videos del portfolio usando el ID de este producto.
                </div>
              )}
            </div>

            <div className="mb-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h3 className="h5 fw-bold text-body-emphasis mb-0">
                    Items / Variantes del Producto
                  </h3>
                  <p className="text-body-secondary small mb-0">
                    Agrega capturas de pantalla, variantes visuales o ítems complementarios.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-outline-success rounded-pill px-3"
                  onClick={handleAddVariant}
                >
                  + Agregar Variante
                </button>
              </div>

              <div className="d-flex flex-column gap-3">
                {variants.map((v, index) => (
                  <div
                    key={index}
                    className="card border border-secondary-subtle bg-body p-3 shadow-sm rounded-3"
                  >
                    <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom border-secondary-subtle">
                      <span className="badge bg-secondary-subtle text-body border border-secondary-subtle">
                        Variante #{index + 1}
                      </span>
                      {variants.length > 1 && (
                        <button
                          type="button"
                          className="btn btn-sm btn-link text-danger text-decoration-none p-0"
                          onClick={() => handleRemoveVariant(index)}
                        >
                          Eliminar variante
                        </button>
                      )}
                    </div>

                    <div className="row g-3">
                      <div className="col-md-6">
                        <SelectImages
                          id={`variant-img-select-${index}`}
                          titleField="Imagen de la variante:"
                          value={v.picture}
                          onChange={(val) => handleVariantPictureChange(index, val)}
                        />
                        {errors[`variantPicture_${index}`] && (
                          <div className="text-danger small mt-1">
                            {errors[`variantPicture_${index}`]}
                          </div>
                        )}
                      </div>

                      <div className="col-md-6">
                        <label
                          htmlFor={`variant-text-${index}`}
                          className="form-label small fw-semibold text-body"
                        >
                          Texto descriptivo de la variante:
                        </label>
                        <RichTextEditor
                          id={`variant-text-${index}`}
                          value={v.text}
                          onChange={(newText) => {
                            handleVariantTextChange(index, newText);
                            if (errors[`variantText_${index}`] && !isRichTextEmpty(newText)) {
                              setErrors((prev) => {
                                const copy = { ...prev };
                                delete copy[`variantText_${index}`];
                                return copy;
                              });
                            }
                          }}
                          placeholder="Descripción breve de lo que representa esta variante o captura..."
                          isInvalid={!!errors[`variantText_${index}`]}
                        />
                        {errors[`variantText_${index}`] && (
                          <div className="text-danger small mt-1">
                            {errors[`variantText_${index}`]}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <DoubleButton
              typeLeft="button"
              onClickLeft={handleGoBack}
              textLeft="Cancelar"
              typeRight="submit"
              textRight="Crear Producto"
              disabledRight={isLoading}
            />
          </form>
        )}
      </div>
    </div>
  );
};

export default CreateProduct;
