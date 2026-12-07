import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Loader, toast } from '@mi-app/components';
import { useAuth } from '../Auth/AuthContext/AuthContext';
import { validLogin, type LoginValidationErrors } from './loginComponents/validate';
import AlertLogin from './AlertLogin';

const PUBLIC_SITE_URL = import.meta.env.VITE_PUBLIC_SITE_URL || 'https://proyectopreact.web.app';

const Login = () => {
  const navigate = useNavigate();
  const { authenticated, login, logout } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [input, setInput] = useState({
    email: '',
    password: '',
  });

  const [error, setError] = useState<LoginValidationErrors>({
    email: '',
    password: '',
  });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    const nextInput = {
      ...input,
      [name]: value,
    };
    setInput(nextInput);
    const validation = validLogin(nextInput);
    setError({
      ...error,
      [name]: validation[name] ?? '',
    });
  }

  const fillDemoCredentials = (email: string, password: string) => {
    const nextInput = { email, password };
    setInput(nextInput);
    setError({ email: '', password: '' });
  };

  const permit = Boolean(
    !input.email.trim() || !input.password.trim() || error.email || error.password || isLoading
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading || permit) return;
    setIsLoading(true);
    try {
      const response = await login(input);
      if (response) {
        setInput({ email: '', password: '' });
        toast.success(`Bienvenido, ${response.name || response.email}`);
        navigate('/admin');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al iniciar sesión';
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="backgroundPages min-vh-100 d-flex align-items-center py-4">
      <div className="container">
        <div className="row justify-content-center align-items-center g-4">
          {/* Columna izquierda: Landing informativa del panel */}
          <div className="col-12 col-lg-6">
            <div className="p-4 p-md-5 rounded-4 shadow backgroundFormColor border border-secondary-subtle">
              <div className="d-flex align-items-center gap-3 mb-4">
                <img src="/logo.png" alt="Logo Antorrg" width="72" height="72" className="rounded-3" />
                <div>
                  <span className="badge text-bg-primary mb-1">Panel Privado</span>
                  <h1 className="h3 fw-bold mb-0">Antorrg Admin</h1>
                </div>
              </div>

              <p className="lead text-body-secondary mb-4">
                Centro de administración integral para gestionar el contenido de la aplicación pública,
                productos, galería de imágenes, videos, usuarios, mensajes de contacto y registros del sistema.
              </p>

              <div className="row g-2 mb-4 small text-body-secondary">
                <div className="col-6">✅ Portada y catálogo</div>
                <div className="col-6">✅ Galería de imágenes</div>
                <div className="col-6">✅ Videos y Acerca de</div>
                <div className="col-6">✅ Logs y Mensajes</div>
              </div>

              <div className="d-flex flex-wrap gap-2">
                <a
                  href={PUBLIC_SITE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                >
                  Ir al sitio público ↗
                </a>
              </div>

              {import.meta.env.DEV && (
                <div className="mt-4 p-3 rounded-3 bg-body-tertiary border border-secondary-subtle small">
                  <div className="fw-semibold mb-2">🧪 Acceso Mock (solo entorno desarrollo):</div>
                  <div className="d-flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-primary"
                      onClick={() => fillDemoCredentials('admin@antorrg.com', 'Admin1234')}
                    >
                      Propietario (admin@antorrg.com)
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary"
                      onClick={() => fillDemoCredentials('editor@antorrg.com', 'Editor1234')}
                    >
                      Editor (editor@antorrg.com)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Columna derecha: Formulario de Login */}
          <div className="col-12 col-md-8 col-lg-5">
            <div className="modal-content backgroundFormColor rounded-4 shadow p-4 border border-secondary-subtle">
              <div className="form-signin w-100">
                {isLoading ? (
                  <Loader fullScreen={false} scale={0.6} text="Verificando credenciales..." />
                ) : authenticated ? (
                  <AlertLogin
                    logout={logout}
                    isLoading={isLoading}
                    setIsLoading={setIsLoading}
                  />
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <div className="text-center mb-4">
                      <h2 className="h4 fw-bold mb-1">Iniciar sesión</h2>
                      <p className="text-body-secondary small mb-0">
                        Ingresa tus credenciales para acceder al panel
                      </p>
                    </div>

                    <div className="form-floating mb-3">
                      <input
                        id="floatingInput"
                        type="email"
                        className={`form-control ${error.email ? 'is-invalid' : ''}`}
                        value={input.email}
                        name="email"
                        placeholder="name@example.com"
                        onChange={handleChange}
                      />
                      <label htmlFor="floatingInput">Correo electrónico</label>
                      {error.email && <p className="errorMsg text-danger small mt-1 mb-0">{error.email}</p>}
                    </div>

                    <div className="form-floating mb-4 position-relative">
                      <input
                        id="floatingPassword"
                        type={showPassword ? 'text' : 'password'}
                        className={`form-control pe-5 ${error.password ? 'is-invalid' : ''}`}
                        value={input.password}
                        name="password"
                        placeholder="Password"
                        onChange={handleChange}
                      />
                      <label htmlFor="floatingPassword">Contraseña</label>
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="buttonEye position-absolute top-50 end-0 translate-middle-y me-2 border-0 bg-transparent"
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                      >
                        <i className={showPassword ? 'bi-svg bi-eye-slash' : 'bi-svg bi-eye'}></i>
                      </button>
                      {error.password && (
                        <p className="errorMsg text-danger small mt-1 mb-0">{error.password}</p>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary w-100 py-2 fw-semibold"
                      disabled={permit}
                    >
                      Ingresar al Panel
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
