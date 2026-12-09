import { zodResolver } from '@hookform/resolvers/zod';
import { LoginInputSchema, type LoginInput } from '@labcontrol/contracts';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { isApiError } from '../../shared/api/http-client';
import { useAuth } from '../../shared/auth/AuthContext';
import { homeForRole } from '../../shared/auth/role-home';
import { AlertMessage } from '../../shared/components/AlertMessage';
import { Button } from '../../shared/components/Button';
import { Field } from '../../shared/components/Field';
import { Icon } from '../../shared/components/Icon';

const DEMO_ACCOUNTS = [
  { email: 'admin@labcontrol.edu', role: 'Administrador' },
  { email: 'encargado@labcontrol.edu', role: 'Encargado' },
  { email: 'docente@labcontrol.edu', role: 'Docente' },
  { email: 'alumno@labcontrol.edu', role: 'Alumno' },
];

export function LoginPage() {
  const { login, status, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [failure, setFailure] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginInputSchema),
    defaultValues: { email: '', password: '' },
  });

  if (status === 'authenticated' && user) {
    return <Navigate to={homeForRole(user.rol)} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      const authenticated = await login(values);
      const state = location.state as { from?: string } | null;
      const from = state?.from;
      const target =
        from && from.startsWith('/') && from !== '/login' ? from : homeForRole(authenticated.rol);
      navigate(target, { replace: true });
    } catch (error) {
      setFailure(
        isApiError(error)
          ? error.message
          : 'No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.'
      );
    }
  });

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero__brand">
          <span className="brand__mark">LC</span>
          <strong>LabControl</strong>
        </div>
        <h1>Préstamo de equipos de laboratorio, sin fricción.</h1>
        <p>
          Solicita, autoriza y entrega equipos con trazabilidad completa. Un solo lugar para el
          inventario, las devoluciones y las incidencias.
        </p>
        <ul className="auth-hero__list">
          <li>
            <span className="auth-hero__check">✓</span>
            Cupos y límites configurables por rol
          </li>
          <li>
            <span className="auth-hero__check">✓</span>
            Caducidad automática de solicitudes
          </li>
          <li>
            <span className="auth-hero__check">✓</span>
            Historial inmutable con auditoría
          </li>
        </ul>
        <div className="auth-hero__glow" aria-hidden="true" />
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <header className="auth-card__header">
            <span className="auth-card__eyebrow">Bienvenido de nuevo</span>
            <h2>Inicia sesión</h2>
            <p>Usa tu correo institucional para acceder.</p>
          </header>

          <form className="form" onSubmit={onSubmit} noValidate>
            {failure ? (
              <AlertMessage tone="error" title="No pudimos iniciar tu sesión">
                {failure}
              </AlertMessage>
            ) : null}

            <Field label="Correo institucional" htmlFor="email" required error={errors.email?.message}>
              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="nombre@labcontrol.edu"
                className="input"
                {...register('email')}
              />
            </Field>

            <Field label="Contraseña" htmlFor="password" required error={errors.password?.message}>
              <div className="input-group">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Tu contraseña"
                  className="input"
                  {...register('password')}
                />
                <button
                  type="button"
                  className="input-group__action"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  <Icon name={showPassword ? 'x' : 'user'} size={16} />
                </button>
              </div>
            </Field>

            <Button type="submit" size="lg" block loading={isSubmitting}>
              Entrar
            </Button>
          </form>

          {import.meta.env.DEV ? (
            <div className="demo-box">
              <div className="demo-box__title">
                <Icon name="key" size={14} />
                Cuentas de demostración
              </div>
              <p className="demo-box__password">
                Contraseña para todas: <code>Labcontrol123!</code>
              </p>
              <div className="demo-box__accounts">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    className="demo-box__account"
                    onClick={() => {
                      setValue('email', account.email, { shouldValidate: true });
                      setValue('password', 'Labcontrol123!', { shouldValidate: true });
                    }}
                  >
                    <span>{account.role}</span>
                    <small>{account.email}</small>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
