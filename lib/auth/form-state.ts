export interface AuthFormState {
  /** Mensaje general del formulario (error o confirmación). */
  message?: string;
  /** Error por campo, indexado por el nombre del campo. */
  fieldErrors?: Record<string, string>;
  /** Valores a devolver al formulario tras un error, sin incluir contraseñas. */
  values?: Record<string, string>;
  /** Indica que la operación se completó y el formulario debe mostrar confirmación. */
  success?: boolean;
}

export const initialAuthFormState: AuthFormState = {};
