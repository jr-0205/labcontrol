import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import request, { type Test } from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.js';
import { hashPassword, verifyPassword } from '../../src/shared/auth/password.js';
import type { Clock } from '../../src/shared/clock.js';
import { createLogger } from '../../src/shared/logging/logger.js';
import type { AppServices } from '../../src/shared/services.js';
import { createUnitOfWork } from '../../src/shared/database/unit-of-work.js';
import { expirePendingRequests } from '../../src/modules/requests/requests.service.js';
import { SEED_PASSWORD } from '../../prisma/seed-helpers.js';

const TABLES = [
  'movimientos',
  'incidencias',
  'parametros',
  'prestamo_detalles',
  'prestamos',
  'solicitud_detalles',
  'solicitudes',
  'equipos',
  'categorias',
  'matriculas',
  'grupos',
  'sesiones',
  'usuarios',
];

const BASE_DATE = new Date('2026-01-05T09:00:00.000Z');

class MutableClock implements Clock {
  private current: Date;
  constructor(initial: Date) {
    this.current = initial;
  }
  now(): Date {
    return new Date(this.current.getTime());
  }
  set(value: Date): void {
    this.current = new Date(value.getTime());
  }
  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}

interface Creds {
  cookie: string;
  csrf: string;
  userId: string;
}

interface Fixtures {
  adminId: string;
  docenteId: string;
  otroDocenteId: string;
  encargadoId: string;
  alumnoId: string;
  alumnaId: string;
  grupoId: string;
  categoriaId: string;
  equipos: string[];
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta ${name} para las pruebas de integración.`);
  }
  return value;
}

let migratorPool: Pool;
let prisma: PrismaClient;
let clock: MutableClock;
let services: AppServices;
let app: ReturnType<typeof createApp>;
let fx: Fixtures;

function withCreds(req: Test, creds: Creds): Test {
  return req.set('Cookie', creds.cookie).set('X-CSRF-Token', creds.csrf);
}

beforeAll(() => {
  migratorPool = new Pool({
    connectionString: requireEnv('TEST_MIGRATION_DATABASE_URL'),
    max: 2,
  });
  prisma = new PrismaClient({ datasourceUrl: requireEnv('TEST_DATABASE_URL') });
  clock = new MutableClock(BASE_DATE);
  services = {
    prisma,
    uow: createUnitOfWork(prisma),
    clock,
    session: { absoluteHours: 8, inactivityMinutes: 30, secure: false },
  };
  app = createApp({
    logger: createLogger('silent', 'test'),
    checkDatabase: async () => true,
    services,
  });
});

afterAll(async () => {
  await prisma?.$disconnect();
  await migratorPool?.end();
});

beforeEach(async () => {
  await migratorPool.query(`TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
  clock.set(BASE_DATE);
  const passwordHash = await hashPassword(SEED_PASSWORD);

  const createUser = (nombre: string, email: string, rol: string) =>
    prisma.usuario.create({
      data: { nombre, email, rol: rol as never, passwordHash },
      select: { id: true },
    });

  const admin = await createUser('Admin', 'admin@test.local', 'ADMIN');
  const docente = await createUser('Docente', 'docente@test.local', 'DOCENTE');
  const otroDocente = await createUser('Otro Docente', 'docente2@test.local', 'DOCENTE');
  const encargado = await createUser('Encargado', 'encargado@test.local', 'ENCARGADO');
  const alumno = await createUser('Alumno', 'alumno@test.local', 'ALUMNO');
  const alumna = await createUser('Alumna', 'alumna@test.local', 'ALUMNO');

  const grupo = await prisma.grupo.create({
    data: { nombre: 'Grupo A', docenteId: docente.id },
    select: { id: true },
  });
  for (const alumnoId of [alumno.id, alumna.id]) {
    await prisma.matricula.create({ data: { grupoId: grupo.id, alumnoId } });
  }

  const categoria = await prisma.categoria.create({
    data: { nombre: 'Laptops' },
    select: { id: true },
  });

  const equipos: string[] = [];
  for (let index = 0; index < 4; index += 1) {
    const equipo = await prisma.equipo.create({
      data: {
        codigoInventario: `EQ-${index}`,
        nombre: `Equipo ${index}`,
        categoriaId: categoria.id,
      },
      select: { id: true },
    });
    equipos.push(equipo.id);
  }

  const parametros = [
    { clave: 'MAX_EQUIPOS_POR_SOLICITUD', valor: '3', tipo: 'INT' as const },
    { clave: 'MAX_SOLICITUDES_ACTIVAS_ALUMNO', valor: '2', tipo: 'INT' as const },
    { clave: 'HORAS_HABILES_CADUCIDAD', valor: '48', tipo: 'INT' as const },
    { clave: 'DIAS_HABILES_LUN_VIE', valor: 'true', tipo: 'BOOLEAN' as const },
  ];
  for (const parametro of parametros) {
    await prisma.parametro.create({
      data: {
        ...parametro,
        descripcion: 'Parámetro de prueba',
        actualizadoPorId: admin.id,
        actualizadoEn: BASE_DATE,
      },
    });
  }

  fx = {
    adminId: admin.id,
    docenteId: docente.id,
    otroDocenteId: otroDocente.id,
    encargadoId: encargado.id,
    alumnoId: alumno.id,
    alumnaId: alumna.id,
    grupoId: grupo.id,
    categoriaId: categoria.id,
    equipos,
  };
});

async function loginAs(email: string, password = SEED_PASSWORD): Promise<Creds> {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  const setCookie = res.headers['set-cookie'] as unknown as string[] | undefined;
  const cookie = (setCookie?.[0] ?? '').split(';')[0] ?? '';
  return { cookie, csrf: res.body.csrfToken as string, userId: res.body.user.id as string };
}

async function createRequestAs(
  creds: Creds,
  equipoIds: string[],
  motivo = 'Práctica de laboratorio'
): Promise<string> {
  const res = await withCreds(request(app).post('/api/requests'), creds).send({
    equipoIds,
    motivo,
    fechaDevolucionPrevista: new Date(BASE_DATE.getTime() + 7 * 86_400_000).toISOString(),
  });
  expect(res.status).toBe(201);
  return res.body.solicitud.id as string;
}

describe('API de autenticación y seguridad (T-03)', () => {
  it('inicia sesión, expone /me y rechaza credenciales inválidas', async () => {
    const creds = await loginAs('alumno@test.local');
    expect(creds.cookie).toContain('labcontrol_sid=');
    expect(creds.csrf.length).toBeGreaterThan(20);

    const me = await withCreds(request(app).get('/api/auth/me'), creds);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('alumno@test.local');

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alumno@test.local', password: 'incorrecta' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('UNAUTHORIZED');
  });

  it('exige CSRF en mutaciones y aplica la matriz de roles', async () => {
    const alumno = await loginAs('alumno@test.local');

    const sinCsrf = await request(app)
      .post('/api/requests')
      .set('Cookie', alumno.cookie)
      .send({ equipoIds: [fx.equipos[0]], motivo: 'Sin token', fechaDevolucionPrevista: BASE_DATE.toISOString() });
    expect(sinCsrf.status).toBe(403);
    expect(sinCsrf.body.error.code).toBe('CSRF_INVALID');

    const users = await withCreds(request(app).get('/api/users'), alumno);
    expect(users.status).toBe(403);
  });
});

describe('Solicitudes (T-06/T-07)', () => {
  it('crea solicitudes y valida duplicados, fechas y límite activo', async () => {
    const alumno = await loginAs('alumno@test.local');

    const duplicado = await withCreds(request(app).post('/api/requests'), alumno).send({
      equipoIds: [fx.equipos[0], fx.equipos[0]],
      motivo: 'Duplicado',
      fechaDevolucionPrevista: new Date(BASE_DATE.getTime() + 86_400_000).toISOString(),
    });
    expect(duplicado.status).toBe(422);

    const pasado = await withCreds(request(app).post('/api/requests'), alumno).send({
      equipoIds: [fx.equipos[0]],
      motivo: 'Fecha pasada',
      fechaDevolucionPrevista: new Date(BASE_DATE.getTime() - 86_400_000).toISOString(),
    });
    expect(pasado.status).toBe(422);

    await createRequestAs(alumno, [fx.equipos[0]]);
    await createRequestAs(alumno, [fx.equipos[1]]);

    const tercera = await withCreds(request(app).post('/api/requests'), alumno).send({
      equipoIds: [fx.equipos[2]],
      motivo: 'Excede límite',
      fechaDevolucionPrevista: new Date(BASE_DATE.getTime() + 86_400_000).toISOString(),
    });
    expect(tercera.status).toBe(409);
    expect(tercera.body.error.code).toBe('CONFLICT_ACTIVE_REQUEST_LIMIT');
  });

  it('autoriza solo el docente del grupo y exige observación al rechazar', async () => {
    const alumno = await loginAs('alumno@test.local');
    const docente = await loginAs('docente@test.local');
    const otro = await loginAs('docente2@test.local');
    const solicitudId = await createRequestAs(alumno, [fx.equipos[0]]);

    const ajeno = await withCreds(
      request(app).post(`/api/requests/${solicitudId}/authorize`),
      otro
    ).send({});
    expect(ajeno.status).toBe(403);

    const rechazo = await withCreds(
      request(app).post(`/api/requests/${solicitudId}/reject`),
      docente
    ).send({});
    expect(rechazo.status).toBe(400);

    const autorizada = await withCreds(
      request(app).post(`/api/requests/${solicitudId}/authorize`),
      docente
    ).send({ observacion: 'Aprobada' });
    expect(autorizada.status).toBe(200);
    expect(autorizada.body.solicitud.estado).toBe('AUTORIZADA');
  });

  it('cancela y caduca solicitudes pendientes por horas hábiles', async () => {
    const alumno = await loginAs('alumno@test.local');

    const cancelable = await createRequestAs(alumno, [fx.equipos[0]]);
    const cancelada = await withCreds(
      request(app).post(`/api/requests/${cancelable}/cancel`),
      alumno
    ).send({});
    expect(cancelada.status).toBe(200);
    expect(cancelada.body.solicitud.estado).toBe('CANCELADA');

    const vencible = await createRequestAs(alumno, [fx.equipos[1]]);
    clock.advance(30 * 86_400_000);
    const expiradas = await expirePendingRequests(services);
    expect(expiradas).toBe(1);

    const fila = await prisma.solicitud.findUnique({ where: { id: vencible } });
    expect(fila?.estado).toBe('VENCIDA');
  });
});

describe('Préstamos y devoluciones (T-08/T-09)', () => {
  it('entrega de forma atómica, devuelve y gestiona daños', async () => {
    const alumno = await loginAs('alumno@test.local');
    const docente = await loginAs('docente@test.local');
    const encargado = await loginAs('encargado@test.local');

    const solicitudId = await createRequestAs(alumno, [fx.equipos[0], fx.equipos[1]]);
    await withCreds(request(app).post(`/api/requests/${solicitudId}/authorize`), docente).send({});

    const entrega = await withCreds(request(app).post('/api/loans/deliver'), encargado).send({
      solicitudId,
    });
    expect(entrega.status).toBe(201);
    expect(entrega.body.prestamo.estado).toBe('ACTIVO');
    const prestamoId = entrega.body.prestamo.id as string;

    const equiposPrestados = await prisma.equipo.findMany({
      where: { id: { in: [fx.equipos[0], fx.equipos[1]] } },
      select: { estado: true },
    });
    expect(equiposPrestados.every((equipo) => equipo.estado === 'PRESTADO')).toBe(true);

    const reentrega = await withCreds(request(app).post('/api/loans/deliver'), encargado).send({
      solicitudId,
    });
    expect(reentrega.status).toBe(409);

    const parcial = await withCreds(
      request(app).post(`/api/loans/${prestamoId}/return`),
      encargado
    ).send({ items: [{ equipoId: fx.equipos[0], estadoDevolucion: 'CONFORME' }] });
    expect(parcial.status).toBe(422);

    const danoSinObs = await withCreds(
      request(app).post(`/api/loans/${prestamoId}/return`),
      encargado
    ).send({
      items: [
        { equipoId: fx.equipos[0], estadoDevolucion: 'CONFORME' },
        { equipoId: fx.equipos[1], estadoDevolucion: 'DANADO' },
      ],
    });
    expect(danoSinObs.status).toBe(422);

    const devolucion = await withCreds(
      request(app).post(`/api/loans/${prestamoId}/return`),
      encargado
    ).send({
      items: [
        { equipoId: fx.equipos[0], estadoDevolucion: 'CONFORME' },
        { equipoId: fx.equipos[1], estadoDevolucion: 'DANADO', observacion: 'Pantalla rota' },
      ],
    });
    expect(devolucion.status).toBe(200);
    expect(devolucion.body.prestamo.estado).toBe('CERRADO');

    const solicitud = await prisma.solicitud.findUnique({ where: { id: solicitudId } });
    expect(solicitud?.estado).toBe('DEVUELTA_CON_DANO');

    const equipoDanado = await prisma.equipo.findUnique({ where: { id: fx.equipos[1] } });
    expect(equipoDanado?.estado).toBe('EN_REVISION');

    const revision = await withCreds(
      request(app).post(`/api/equipment/${fx.equipos[1]}/review`),
      encargado
    ).send({ decision: 'DISPONIBLE', observacion: 'Reparado' });
    expect(revision.status).toBe(200);
    expect(revision.body.equipo.estado).toBe('DISPONIBLE');
  });
});

describe('Parámetros (T-03)', () => {
  it('permite al admin actualizar límites y valida el tipo', async () => {
    const admin = await loginAs('admin@test.local');
    const alumno = await loginAs('alumno@test.local');

    const denegado = await withCreds(
      request(app).patch('/api/parameters/MAX_EQUIPOS_POR_SOLICITUD'),
      alumno
    ).send({ valor: '1' });
    expect(denegado.status).toBe(403);

    const invalido = await withCreds(
      request(app).patch('/api/parameters/MAX_EQUIPOS_POR_SOLICITUD'),
      admin
    ).send({ valor: '0' });
    expect(invalido.status).toBe(422);

    const ok = await withCreds(
      request(app).patch('/api/parameters/MAX_EQUIPOS_POR_SOLICITUD'),
      admin
    ).send({ valor: '1' });
    expect(ok.status).toBe(200);

    const limits = await withCreds(request(app).get('/api/parameters/limits'), alumno);
    expect(limits.status).toBe(200);
    expect(limits.body.limits.maxEquiposPorSolicitud).toBe(1);
  });
});

describe('Incidencias e historial (T-09/T-10)', () => {
  it('registra incidencias sin cambiar el estado del equipo y las valida', async () => {
    const alumno = await loginAs('alumno@test.local');
    const encargado = await loginAs('encargado@test.local');

    const creada = await withCreds(request(app).post('/api/incidents'), alumno).send({
      equipoId: fx.equipos[2],
      descripcion: 'No enciende correctamente',
      severidad: 'MEDIA',
    });
    expect(creada.status).toBe(201);
    const incidenciaId = creada.body.incidencia.id as string;

    const equipo = await prisma.equipo.findUnique({ where: { id: fx.equipos[2] } });
    expect(equipo?.estado).toBe('DISPONIBLE');

    const validada = await withCreds(
      request(app).post(`/api/incidents/${incidenciaId}/validate`),
      encargado
    ).send({ observacion: 'Confirmada' });
    expect(validada.status).toBe(200);
    expect(validada.body.incidencia.validada).toBe(true);
  });

  it('mantiene el historial inmutable y registra correcciones enlazadas', async () => {
    const admin = await loginAs('admin@test.local');
    const alumno = await loginAs('alumno@test.local');

    await createRequestAs(alumno, [fx.equipos[0]]);

    const historial = await withCreds(request(app).get('/api/history'), admin);
    expect(historial.status).toBe(200);
    const movimiento = historial.body.items[0];
    expect(movimiento).toBeTruthy();

    const correccion = await withCreds(
      request(app).post(`/api/history/${movimiento.id}/correction`),
      admin
    ).send({ observacion: 'Corrección de prueba' });
    expect(correccion.status).toBe(201);
    expect(correccion.body.movimiento.correctsMovementId).toBe(movimiento.id);

    const original = await prisma.movimiento.findUnique({ where: { id: movimiento.id } });
    expect(original?.observacion).toBe(movimiento.observacion);

    const reporte = await withCreds(request(app).get('/api/reports/summary'), admin);
    expect(reporte.status).toBe(200);
    expect(reporte.body.reporte.total).toBeGreaterThanOrEqual(2);
  });
});

describe('Hash de contraseñas (T-03)', () => {
  it('usa argon2id y verifica correctamente', async () => {
    const hash = await hashPassword('Secreta123!');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(hash, 'Secreta123!')).toBe(true);
    expect(await verifyPassword(hash, 'otra')).toBe(false);
  });
});
