import { z } from "zod";

/**
 * Política de contraseña (Fase 3) — espejo de la del backend
 * (`basictech-api/src/auth/dto/password-policy.ts`): al crear o cambiar
 * una contraseña se exige mínimo 8 caracteres con al menos una
 * minúscula, una mayúscula y un número, y máximo 72 (límite de bcrypt).
 *
 * No aplica al login, para no bloquear cuentas creadas antes de la política.
 */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_MESSAGE =
  "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número";

export const strongPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, PASSWORD_MESSAGE)
  .max(PASSWORD_MAX_LENGTH, PASSWORD_MESSAGE)
  .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/, PASSWORD_MESSAGE);
