import { hash, verify } from '@node-rs/argon2';

/**
 * Hash de contraseña con Argon2id (D-15). `@node-rs/argon2` trae binarios
 * precompilados, por lo que funciona en Windows sin scripts de instalación.
 */
export async function hashPassword(plain: string): Promise<string> {
  return hash(plain, {
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
    outputLen: 32,
  });
}

export async function verifyPassword(passwordHash: string, plain: string): Promise<boolean> {
  try {
    return await verify(passwordHash, plain);
  } catch {
    return false;
  }
}
