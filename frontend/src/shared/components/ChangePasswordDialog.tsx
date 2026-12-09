import { zodResolver } from '@hookform/resolvers/zod';
import { ChangePasswordInputSchema } from '@labcontrol/contracts';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { isApiError } from '../api/http-client';
import { useAuth } from '../auth/AuthContext';
import { AlertMessage } from './AlertMessage';
import { Button } from './Button';
import { Field } from './Field';
import { Modal } from './Modal';
import { useToast } from './Toast';

const schema = ChangePasswordInputSchema.extend({
  confirmPassword: z.string().min(1, 'Confirma la nueva contraseña.'),
}).refine((values) => values.newPassword === values.confirmPassword, {
  path: ['confirmPassword'],
  message: 'Las contraseñas nuevas no coinciden.',
});

type FormValues = z.infer<typeof schema>;

export function ChangePasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { changePassword } = useAuth();
  const toast = useToast();
  const [failure, setFailure] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const close = () => {
    reset();
    setFailure(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (values) => {
    setFailure(null);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Tu contraseña se actualizó correctamente.');
      close();
    } catch (error) {
      setFailure(
        isApiError(error) ? error.message : 'No se pudo cambiar la contraseña. Intenta de nuevo.'
      );
    }
  });

  return (
    <Modal
      open={open}
      onClose={close}
      title="Cambiar contraseña"
      description="Tu sesión se mantiene activa después del cambio."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Cancelar
          </Button>
          <Button onClick={onSubmit} loading={isSubmitting}>
            Guardar contraseña
          </Button>
        </>
      }
    >
      <form className="form" onSubmit={onSubmit} noValidate>
        {failure ? <AlertMessage tone="error">{failure}</AlertMessage> : null}
        <Field label="Contraseña actual" htmlFor="currentPassword" required error={errors.currentPassword?.message}>
          <input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            className="input"
            {...register('currentPassword')}
          />
        </Field>
        <Field
          label="Nueva contraseña"
          htmlFor="newPassword"
          required
          hint="Mínimo 8 caracteres."
          error={errors.newPassword?.message}
        >
          <input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            className="input"
            {...register('newPassword')}
          />
        </Field>
        <Field
          label="Confirmar nueva contraseña"
          htmlFor="confirmPassword"
          required
          error={errors.confirmPassword?.message}
        >
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            className="input"
            {...register('confirmPassword')}
          />
        </Field>
      </form>
    </Modal>
  );
}
