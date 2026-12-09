import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/shared/auth/password.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..', '..');
const rootEnvFile = path.join(repoRoot, '.env');
if (existsSync(rootEnvFile)) {
  process.loadEnvFile(rootEnvFile);
}

/**
 * Contrasena conocida para los entornos de demostracion y pruebas (argon2id).
 * No usar en produccion.
 */
export const SEED_PASSWORD = 'Labcontrol123!';

type Rol = 'ALUMNO' | 'DOCENTE' | 'ENCARGADO' | 'ADMIN';
type TipoParametro = 'INT' | 'BOOLEAN' | 'STRING';

export interface SeedTarget {
  emailDomain: string;
  codePrefix: string;
  groupName: string;
}

function createClient(useTestDatabase: boolean): PrismaClient {
  if (useTestDatabase) {
    const testUrl = process.env.TEST_DATABASE_URL;
    if (!testUrl) {
      throw new Error('TEST_DATABASE_URL no está definida para el sembrador de pruebas.');
    }
    process.env.DATABASE_URL = testUrl;
  }
  return new PrismaClient();
}

export async function runSeed(useTestDatabase: boolean, target: SeedTarget): Promise<void> {
  const prisma = createClient(useTestDatabase);
  try {
    await seedDataset(prisma, target);
  } finally {
    await prisma.$disconnect();
  }
}

async function upsertUser(
  prisma: PrismaClient,
  nombre: string,
  email: string,
  rol: Rol,
  passwordHash: string
): Promise<{ id: string }> {
  return prisma.usuario.upsert({
    where: { email },
    update: { nombre, rol, activo: true, passwordHash },
    create: { nombre, email, rol, passwordHash },
    select: { id: true },
  });
}

async function seedDataset(prisma: PrismaClient, target: SeedTarget): Promise<void> {
  const { emailDomain, codePrefix, groupName } = target;
  const passwordHash = await hashPassword(SEED_PASSWORD);

  const admin = await upsertUser(prisma, 'Ana Administradora', `admin@${emailDomain}`, 'ADMIN', passwordHash);
  const docente = await upsertUser(prisma, 'Dario Docente', `docente@${emailDomain}`, 'DOCENTE', passwordHash);
  const encargado = await upsertUser(prisma, 'Elena Encargada', `encargado@${emailDomain}`, 'ENCARGADO', passwordHash);
  const alumno = await upsertUser(prisma, 'Alberto Alumno', `alumno@${emailDomain}`, 'ALUMNO', passwordHash);
  const alumna = await upsertUser(prisma, 'Beatriz Alumna', `alumna@${emailDomain}`, 'ALUMNO', passwordHash);

  const grupo = await prisma.grupo.upsert({
    where: { nombre: groupName },
    update: { docenteId: docente.id, activo: true },
    create: { nombre: groupName, docenteId: docente.id },
    select: { id: true },
  });

  for (const alumnoId of [alumno.id, alumna.id]) {
    await prisma.matricula.upsert({
      where: { grupoId_alumnoId: { grupoId: grupo.id, alumnoId } },
      update: {},
      create: { grupoId: grupo.id, alumnoId },
    });
  }

  const categoryNames = ['Laptops', 'Proyectores', 'Cables', 'Herramientas'];
  const categories = new Map<string, string>();
  for (const nombre of categoryNames) {
    const categoria = await prisma.categoria.upsert({
      where: { nombre },
      update: { activo: true },
      create: { nombre },
      select: { id: true },
    });
    categories.set(nombre, categoria.id);
  }

  const equipos = [
    { codigo: `${codePrefix}-LAP-001`, nombre: 'Laptop Dell Latitude', categoria: 'Laptops' },
    { codigo: `${codePrefix}-LAP-002`, nombre: 'Laptop HP ProBook', categoria: 'Laptops' },
    { codigo: `${codePrefix}-PRO-001`, nombre: 'Proyector Epson', categoria: 'Proyectores' },
    { codigo: `${codePrefix}-CAB-001`, nombre: 'Cable HDMI 3 m', categoria: 'Cables' },
    { codigo: `${codePrefix}-HER-001`, nombre: 'Kit de destornilladores', categoria: 'Herramientas' },
  ];

  for (const equipo of equipos) {
    const categoriaId = categories.get(equipo.categoria);
    if (!categoriaId) {
      throw new Error(`Categoría no encontrada al sembrar: ${equipo.categoria}`);
    }
    await prisma.equipo.upsert({
      where: { codigoInventario: equipo.codigo },
      update: { nombre: equipo.nombre, categoriaId },
      create: {
        codigoInventario: equipo.codigo,
        nombre: equipo.nombre,
        categoriaId,
      },
    });
  }

  const parametros: Array<{
    clave: string;
    valor: string;
    tipo: TipoParametro;
    descripcion: string;
  }> = [
    {
      clave: 'MAX_EQUIPOS_POR_SOLICITUD',
      valor: '3',
      tipo: 'INT',
      descripcion: 'Máximo de equipos permitidos por solicitud (RN-08).',
    },
    {
      clave: 'MAX_SOLICITUDES_ACTIVAS_ALUMNO',
      valor: '2',
      tipo: 'INT',
      descripcion: 'Máximo de solicitudes activas por alumno (RN-17).',
    },
    {
      clave: 'HORAS_HABILES_CADUCIDAD',
      valor: '48',
      tipo: 'INT',
      descripcion: 'Horas hábiles antes de caducar una solicitud pendiente (RN-10).',
    },
    {
      clave: 'DIAS_HABILES_LUN_VIE',
      valor: 'true',
      tipo: 'BOOLEAN',
      descripcion: 'Si el cálculo de horas hábiles usa lunes a viernes (D-09).',
    },
  ];

  const ahora = new Date();
  for (const parametro of parametros) {
    await prisma.parametro.upsert({
      where: { clave: parametro.clave },
      update: {
        valor: parametro.valor,
        tipo: parametro.tipo,
        descripcion: parametro.descripcion,
        actualizadoPorId: admin.id,
        actualizadoEn: ahora,
      },
      create: {
        clave: parametro.clave,
        valor: parametro.valor,
        tipo: parametro.tipo,
        descripcion: parametro.descripcion,
        actualizadoPorId: admin.id,
        actualizadoEn: ahora,
      },
    });
  }

  console.log(
    `[seed] OK -> usuarios=${5} grupos=${1} categorias=${categoryNames.length} equipos=${equipos.length} parametros=${parametros.length} encargado=${encargado.id}`
  );
}
