import { Pool, type PoolClient } from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

interface PgError {
  code?: string;
  constraint?: string;
}

type Queryable = Pool | PoolClient;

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

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Falta ${name}. Definela en .env (ver .env.example) y aplica migraciones con "npm run db:migrate:test".`
    );
  }
  return value;
}

function toPgConnectionString(url: string): string {
  const parsed = new URL(url);
  parsed.searchParams.delete('schema');
  return parsed.toString();
}

let migratorPool: Pool;
let appPool: Pool;

beforeAll(() => {
  migratorPool = new Pool({
    connectionString: toPgConnectionString(requireEnv('TEST_MIGRATION_DATABASE_URL')),
    max: 2,
  });
  appPool = new Pool({
    connectionString: toPgConnectionString(requireEnv('TEST_DATABASE_URL')),
    max: 2,
  });
});

afterAll(async () => {
  await migratorPool?.end();
  await appPool?.end();
});

beforeEach(async () => {
  await migratorPool.query(`TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
});

function randomSuffix(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`.toLowerCase();
}

async function expectPgError(
  client: Queryable,
  sql: string,
  values: unknown[] = []
): Promise<PgError> {
  try {
    await client.query(sql, values);
  } catch (error) {
    return error as PgError;
  }
  throw new Error('Se esperaba un error de PostgreSQL, pero la consulta fue exitosa.');
}

async function insertUser(
  client: Queryable,
  rol: 'ALUMNO' | 'DOCENTE' | 'ENCARGADO' | 'ADMIN',
  suffix: string
): Promise<string> {
  const result = await client.query<{ id: string }>(
    `INSERT INTO usuarios (nombre, email, password_hash, rol)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [`Usuario ${rol}`, `${rol.toLowerCase()}-${suffix}@test.local`, 'x', rol]
  );
  const id = result.rows[0]?.id;
  if (!id) {
    throw new Error('La inserción de usuario no devolvió id.');
  }
  return id;
}

interface Fixtures {
  alumnoId: string;
  docenteId: string;
  encargadoId: string;
  grupoId: string;
  categoriaId: string;
  equipoIds: string[];
}

async function createFixtures(client: Pool | PoolClient, equipoCount = 1): Promise<Fixtures> {
  const suffix = randomSuffix();
  const docenteId = await insertUser(client, 'DOCENTE', suffix);
  const alumnoId = await insertUser(client, 'ALUMNO', suffix);
  const encargadoId = await insertUser(client, 'ENCARGADO', suffix);

  const grupo = await client.query<{ id: string }>(
    `INSERT INTO grupos (nombre, docente_id) VALUES ($1, $2) RETURNING id`,
    [`grupo-${suffix}`, docenteId]
  );
  const grupoId = grupo.rows[0]?.id;
  if (!grupoId) {
    throw new Error('La inserción de grupo no devolvió id.');
  }

  const categoria = await client.query<{ id: string }>(
    `INSERT INTO categorias (nombre) VALUES ($1) RETURNING id`,
    [`categoria-${suffix}`]
  );
  const categoriaId = categoria.rows[0]?.id;
  if (!categoriaId) {
    throw new Error('La inserción de categoría no devolvió id.');
  }

  const equipoIds: string[] = [];
  for (let index = 0; index < equipoCount; index += 1) {
    const equipo = await client.query<{ id: string }>(
      `INSERT INTO equipos (codigo_inventario, nombre, categoria_id)
       VALUES ($1, $2, $3) RETURNING id`,
      [`EQ-${suffix}-${index}`, `Equipo ${index}`, categoriaId]
    );
    const equipoId = equipo.rows[0]?.id;
    if (!equipoId) {
      throw new Error('La inserción de equipo no devolvió id.');
    }
    equipoIds.push(equipoId);
  }

  return { alumnoId, docenteId, encargadoId, grupoId, categoriaId, equipoIds };
}

async function createSolicitud(client: Pool | PoolClient, fixtures: Fixtures): Promise<string> {
  const result = await client.query<{ id: string }>(
    `INSERT INTO solicitudes
       (alumno_id, grupo_id, docente_id, motivo, fecha_solicitud, fecha_devolucion_prevista)
     VALUES ($1, $2, $3, 'Préstamo de prueba', now(), now() + interval '2 days')
     RETURNING id`,
    [fixtures.alumnoId, fixtures.grupoId, fixtures.docenteId]
  );
  const id = result.rows[0]?.id;
  if (!id) {
    throw new Error('La inserción de solicitud no devolvió id.');
  }
  return id;
}

describe('Restricciones de base de datos (T-02)', () => {
  it('RN-03: rechaza una solicitud donde el alumno es el mismo docente', async () => {
    const fixtures = await createFixtures(migratorPool);

    const error = await expectPgError(
      migratorPool,
      `INSERT INTO solicitudes
         (alumno_id, grupo_id, docente_id, motivo, fecha_solicitud, fecha_devolucion_prevista)
       VALUES ($1, $2, $1, 'Autoasignación', now(), now() + interval '2 days')`,
      [fixtures.docenteId, fixtures.grupoId]
    );

    expect(error.code).toBe('23514');
    expect(error.constraint).toBe('solicitudes_alumno_distinto_docente');
  });

  it('RN-08: rechaza una devolución prevista no posterior a la solicitud', async () => {
    const fixtures = await createFixtures(migratorPool);

    const error = await expectPgError(
      migratorPool,
      `INSERT INTO solicitudes
         (alumno_id, grupo_id, docente_id, motivo, fecha_solicitud, fecha_devolucion_prevista)
       VALUES ($1, $2, $3, 'Fecha inválida', now(), now())`,
      [fixtures.alumnoId, fixtures.grupoId, fixtures.docenteId]
    );

    expect(error.code).toBe('23514');
    expect(error.constraint).toBe('solicitudes_devolucion_posterior');
  });

  it('RN-09: impide el mismo equipo dos veces en una solicitud', async () => {
    const fixtures = await createFixtures(migratorPool);
    const solicitudId = await createSolicitud(migratorPool, fixtures);
    const equipoId = fixtures.equipoIds[0];
    if (!equipoId) {
      throw new Error('Falta el equipo de prueba.');
    }

    await migratorPool.query(
      `INSERT INTO solicitud_detalles (solicitud_id, equipo_id) VALUES ($1, $2)`,
      [solicitudId, equipoId]
    );

    const error = await expectPgError(
      migratorPool,
      `INSERT INTO solicitud_detalles (solicitud_id, equipo_id) VALUES ($1, $2)`,
      [solicitudId, equipoId]
    );

    expect(error.code).toBe('23505');
    expect(error.constraint).toBe('solicitud_detalles_pkey');
  });

  it('RN-16: uq_equipo_prestamo_activo impide dos préstamos activos del mismo equipo', async () => {
    const fixtures = await createFixtures(migratorPool);
    const equipoId = fixtures.equipoIds[0];
    if (!equipoId) {
      throw new Error('Falta el equipo de prueba.');
    }

    const primeraSolicitud = await createSolicitud(migratorPool, fixtures);
    const segundaSolicitud = await createSolicitud(migratorPool, fixtures);

    const primerPrestamo = await migratorPool.query<{ id: string }>(
      `INSERT INTO prestamos (solicitud_id, encargado_entrega_id, fecha_entrega)
       VALUES ($1, $2, now()) RETURNING id`,
      [primeraSolicitud, fixtures.encargadoId]
    );
    const segundoPrestamo = await migratorPool.query<{ id: string }>(
      `INSERT INTO prestamos (solicitud_id, encargado_entrega_id, fecha_entrega)
       VALUES ($1, $2, now()) RETURNING id`,
      [segundaSolicitud, fixtures.encargadoId]
    );

    const primerPrestamoId = primerPrestamo.rows[0]?.id;
    const segundoPrestamoId = segundoPrestamo.rows[0]?.id;
    if (!primerPrestamoId || !segundoPrestamoId) {
      throw new Error('La inserción de préstamo no devolvió id.');
    }

    await migratorPool.query(
      `INSERT INTO prestamo_detalles (prestamo_id, equipo_id, activo) VALUES ($1, $2, true)`,
      [primerPrestamoId, equipoId]
    );

    const error = await expectPgError(
      migratorPool,
      `INSERT INTO prestamo_detalles (prestamo_id, equipo_id, activo) VALUES ($1, $2, true)`,
      [segundoPrestamoId, equipoId]
    );

    expect(error.code).toBe('23505');
    expect(error.constraint).toBe('uq_equipo_prestamo_activo');
  });

  it('RN-15: labcontrol_app no puede actualizar ni borrar movimientos', async () => {
    const movimiento = await migratorPool.query<{ id: string }>(
      `INSERT INTO movimientos (entidad, entidad_id, estado_nuevo)
       VALUES ('EQUIPO', 'equipo-demo', 'DISPONIBLE') RETURNING id`
    );
    const movimientoId = movimiento.rows[0]?.id;
    if (!movimientoId) {
      throw new Error('La inserción de movimiento no devolvió id.');
    }

    const insertApp = await appPool.query(
      `INSERT INTO movimientos (entidad, entidad_id, estado_nuevo)
       VALUES ('EQUIPO', 'equipo-app', 'DISPONIBLE')`
    );
    expect(insertApp.rowCount).toBe(1);

    const client = await appPool.connect();
    try {
      const updateError = await expectPgError(
        client,
        `UPDATE movimientos SET estado_nuevo = 'CANCELADA' WHERE id = $1`,
        [movimientoId]
      );
      expect(updateError.code).toBe('42501');

      const deleteError = await expectPgError(
        client,
        `DELETE FROM movimientos WHERE id = $1`,
        [movimientoId]
      );
      expect(deleteError.code).toBe('42501');
    } finally {
      client.release();
    }

    const verificacion = await migratorPool.query<{ estado_nuevo: string }>(
      `SELECT estado_nuevo FROM movimientos WHERE id = $1`,
      [movimientoId]
    );
    expect(verificacion.rowCount).toBe(1);
    expect(verificacion.rows[0]?.estado_nuevo).toBe('DISPONIBLE');
  });

  it('RN-11: el estado BAJA debe ser coherente con activo=false', async () => {
    const fixtures = await createFixtures(migratorPool);

    const error = await expectPgError(
      migratorPool,
      `INSERT INTO equipos (codigo_inventario, nombre, categoria_id, estado, activo)
       VALUES ('EQ-BAJA-INCOHERENTE', 'Equipo inconsistente', $1, 'BAJA', true)`,
      [fixtures.categoriaId]
    );

    expect(error.code).toBe('23514');
    expect(error.constraint).toBe('equipos_estado_activo_coherente');
  });
});
