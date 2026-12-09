-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ALUMNO', 'DOCENTE', 'ENCARGADO', 'ADMIN');

-- CreateEnum
CREATE TYPE "EstadoEquipo" AS ENUM ('DISPONIBLE', 'PRESTADO', 'EN_REVISION', 'BAJA');

-- CreateEnum
CREATE TYPE "EstadoSolicitud" AS ENUM ('PENDIENTE', 'AUTORIZADA', 'RECHAZADA', 'CANCELADA', 'VENCIDA', 'EN_PRESTAMO', 'DEVUELTA', 'DEVUELTA_CON_DANO');

-- CreateEnum
CREATE TYPE "EstadoPrestamo" AS ENUM ('ACTIVO', 'CERRADO');

-- CreateEnum
CREATE TYPE "EstadoDevolucionEquipo" AS ENUM ('CONFORME', 'DANADO');

-- CreateEnum
CREATE TYPE "SeveridadIncidencia" AS ENUM ('BAJA', 'MEDIA', 'ALTA');

-- CreateEnum
CREATE TYPE "TipoParametro" AS ENUM ('INT', 'BOOLEAN', 'STRING');

-- CreateEnum
CREATE TYPE "EntidadMovimiento" AS ENUM ('SOLICITUD', 'EQUIPO', 'PRESTAMO', 'PARAMETRO');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nombre" VARCHAR(120) NOT NULL,
    "email" VARCHAR(160) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sesiones" (
    "id" VARCHAR(128) NOT NULL,
    "usuario_id" UUID NOT NULL,
    "csrf_token" VARCHAR(128) NOT NULL,
    "creado_en" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ultima_actividad" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expira_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sesiones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "grupos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nombre" VARCHAR(80) NOT NULL,
    "docente_id" UUID NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "grupos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matriculas" (
    "grupo_id" UUID NOT NULL,
    "alumno_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "matriculas_pkey" PRIMARY KEY ("grupo_id","alumno_id")
);

-- CreateTable
CREATE TABLE "categorias" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nombre" VARCHAR(80) NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "codigo_inventario" VARCHAR(50) NOT NULL,
    "nombre" VARCHAR(120) NOT NULL,
    "descripcion" TEXT,
    "categoria_id" UUID NOT NULL,
    "estado" "EstadoEquipo" NOT NULL DEFAULT 'DISPONIBLE',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "motivo_baja" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "equipos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solicitudes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "alumno_id" UUID NOT NULL,
    "grupo_id" UUID NOT NULL,
    "docente_id" UUID NOT NULL,
    "estado" "EstadoSolicitud" NOT NULL DEFAULT 'PENDIENTE',
    "motivo" TEXT NOT NULL,
    "fecha_solicitud" TIMESTAMPTZ(6) NOT NULL,
    "fecha_devolucion_prevista" TIMESTAMPTZ(6) NOT NULL,
    "observacion_decision" TEXT,
    "decidido_en" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "solicitudes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "solicitud_detalles" (
    "solicitud_id" UUID NOT NULL,
    "equipo_id" UUID NOT NULL,

    CONSTRAINT "solicitud_detalles_pkey" PRIMARY KEY ("solicitud_id","equipo_id")
);

-- CreateTable
CREATE TABLE "prestamos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "solicitud_id" UUID NOT NULL,
    "encargado_entrega_id" UUID NOT NULL,
    "encargado_devolucion_id" UUID,
    "fecha_entrega" TIMESTAMPTZ(6) NOT NULL,
    "fecha_devolucion_real" TIMESTAMPTZ(6),
    "estado" "EstadoPrestamo" NOT NULL DEFAULT 'ACTIVO',
    "atrasado" BOOLEAN NOT NULL DEFAULT false,
    "observacion_devolucion" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prestamos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prestamo_detalles" (
    "prestamo_id" UUID NOT NULL,
    "equipo_id" UUID NOT NULL,
    "estado_devolucion" "EstadoDevolucionEquipo",
    "observacion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "prestamo_detalles_pkey" PRIMARY KEY ("prestamo_id","equipo_id")
);

-- CreateTable
CREATE TABLE "movimientos" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "entidad" "EntidadMovimiento" NOT NULL,
    "entidad_id" VARCHAR(64) NOT NULL,
    "estado_anterior" VARCHAR(60),
    "estado_nuevo" VARCHAR(60) NOT NULL,
    "usuario_id" UUID,
    "es_sistema" BOOLEAN NOT NULL DEFAULT false,
    "fecha" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observacion" TEXT,
    "movimiento_anterior_id" UUID,

    CONSTRAINT "movimientos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "incidencias" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "equipo_id" UUID NOT NULL,
    "prestamo_id" UUID,
    "reportado_por_id" UUID NOT NULL,
    "validada_por_id" UUID,
    "descripcion" TEXT NOT NULL,
    "severidad" "SeveridadIncidencia" NOT NULL,
    "validada" BOOLEAN NOT NULL DEFAULT false,
    "observacion_validacion" TEXT,
    "fecha" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "incidencias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "parametros" (
    "clave" VARCHAR(60) NOT NULL,
    "valor" VARCHAR(120) NOT NULL,
    "tipo" "TipoParametro" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "actualizado_por_id" UUID NOT NULL,
    "actualizado_en" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "parametros_pkey" PRIMARY KEY ("clave")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "sesiones_usuario_id_idx" ON "sesiones"("usuario_id");

-- CreateIndex
CREATE INDEX "sesiones_expira_en_idx" ON "sesiones"("expira_en");

-- CreateIndex
CREATE UNIQUE INDEX "grupos_nombre_key" ON "grupos"("nombre");

-- CreateIndex
CREATE INDEX "grupos_docente_id_idx" ON "grupos"("docente_id");

-- CreateIndex
CREATE INDEX "matriculas_alumno_id_idx" ON "matriculas"("alumno_id");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_nombre_key" ON "categorias"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "equipos_codigo_inventario_key" ON "equipos"("codigo_inventario");

-- CreateIndex
CREATE INDEX "equipos_categoria_id_estado_idx" ON "equipos"("categoria_id", "estado");

-- CreateIndex
CREATE INDEX "solicitudes_alumno_id_estado_idx" ON "solicitudes"("alumno_id", "estado");

-- CreateIndex
CREATE INDEX "solicitudes_docente_id_estado_idx" ON "solicitudes"("docente_id", "estado");

-- CreateIndex
CREATE INDEX "solicitudes_estado_fecha_solicitud_idx" ON "solicitudes"("estado", "fecha_solicitud");

-- CreateIndex
CREATE UNIQUE INDEX "prestamos_solicitud_id_key" ON "prestamos"("solicitud_id");

-- CreateIndex
CREATE INDEX "prestamos_estado_idx" ON "prestamos"("estado");

-- CreateIndex
CREATE INDEX "movimientos_entidad_entidad_id_fecha_idx" ON "movimientos"("entidad", "entidad_id", "fecha");

-- CreateIndex
CREATE INDEX "movimientos_usuario_id_fecha_idx" ON "movimientos"("usuario_id", "fecha");

-- CreateIndex
CREATE INDEX "incidencias_equipo_id_validada_idx" ON "incidencias"("equipo_id", "validada");

-- CreateIndex
CREATE INDEX "incidencias_reportado_por_id_idx" ON "incidencias"("reportado_por_id");

-- AddForeignKey
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grupos" ADD CONSTRAINT "grupos_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_grupo_id_fkey" FOREIGN KEY ("grupo_id") REFERENCES "grupos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "matriculas" ADD CONSTRAINT "matriculas_alumno_id_fkey" FOREIGN KEY ("alumno_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equipos" ADD CONSTRAINT "equipos_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitudes" ADD CONSTRAINT "solicitudes_alumno_id_fkey" FOREIGN KEY ("alumno_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitudes" ADD CONSTRAINT "solicitudes_docente_id_fkey" FOREIGN KEY ("docente_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitudes" ADD CONSTRAINT "solicitudes_grupo_id_fkey" FOREIGN KEY ("grupo_id") REFERENCES "grupos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_detalles" ADD CONSTRAINT "solicitud_detalles_solicitud_id_fkey" FOREIGN KEY ("solicitud_id") REFERENCES "solicitudes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "solicitud_detalles" ADD CONSTRAINT "solicitud_detalles_equipo_id_fkey" FOREIGN KEY ("equipo_id") REFERENCES "equipos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestamos" ADD CONSTRAINT "prestamos_solicitud_id_fkey" FOREIGN KEY ("solicitud_id") REFERENCES "solicitudes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestamos" ADD CONSTRAINT "prestamos_encargado_entrega_id_fkey" FOREIGN KEY ("encargado_entrega_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestamos" ADD CONSTRAINT "prestamos_encargado_devolucion_id_fkey" FOREIGN KEY ("encargado_devolucion_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestamo_detalles" ADD CONSTRAINT "prestamo_detalles_prestamo_id_fkey" FOREIGN KEY ("prestamo_id") REFERENCES "prestamos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prestamo_detalles" ADD CONSTRAINT "prestamo_detalles_equipo_id_fkey" FOREIGN KEY ("equipo_id") REFERENCES "equipos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos" ADD CONSTRAINT "movimientos_movimiento_anterior_id_fkey" FOREIGN KEY ("movimiento_anterior_id") REFERENCES "movimientos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidencias" ADD CONSTRAINT "incidencias_equipo_id_fkey" FOREIGN KEY ("equipo_id") REFERENCES "equipos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidencias" ADD CONSTRAINT "incidencias_prestamo_id_fkey" FOREIGN KEY ("prestamo_id") REFERENCES "prestamos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidencias" ADD CONSTRAINT "incidencias_reportado_por_id_fkey" FOREIGN KEY ("reportado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incidencias" ADD CONSTRAINT "incidencias_validada_por_id_fkey" FOREIGN KEY ("validada_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "parametros" ADD CONSTRAINT "parametros_actualizado_por_id_fkey" FOREIGN KEY ("actualizado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================================
-- Restricciones e invariantes adicionales (docs/PLAN_DESARROLLO.md §3.2)
-- No expresables en el esquema Prisma; se aplican en SQL para blindar las reglas.
-- ============================================================================

-- Usuarios: nombre no vacío y email normalizado en minúsculas
ALTER TABLE "usuarios"
    ADD CONSTRAINT "usuarios_nombre_no_vacio" CHECK (char_length(trim("nombre")) > 0);
ALTER TABLE "usuarios"
    ADD CONSTRAINT "usuarios_email_minusculas" CHECK ("email" = lower("email"));

-- Equipos: estado BAJA coherente con activo (RN-11 / INVARIANTE de baja lógica)
ALTER TABLE "equipos"
    ADD CONSTRAINT "equipos_estado_activo_coherente"
    CHECK (("estado" = 'BAJA' AND "activo" = false) OR ("estado" <> 'BAJA' AND "activo" = true));

-- Solicitudes: no autoasignación (RN-03) y devolución posterior a la solicitud (RN-08)
ALTER TABLE "solicitudes"
    ADD CONSTRAINT "solicitudes_alumno_distinto_docente" CHECK ("alumno_id" <> "docente_id");
ALTER TABLE "solicitudes"
    ADD CONSTRAINT "solicitudes_devolucion_posterior"
    CHECK ("fecha_devolucion_prevista" > "fecha_solicitud");

-- RN-16: un equipo solo puede participar en un préstamo activo a la vez
CREATE UNIQUE INDEX "uq_equipo_prestamo_activo"
    ON "prestamo_detalles" ("equipo_id")
    WHERE "activo" = true;

-- ============================================================================
-- Permisos del rol operativo (docs/PLAN_DESARROLLO.md §3.3)
-- labcontrol_app: SELECT/INSERT/UPDATE en tablas operativas;
-- movimientos es append-only (RN-15); DELETE solo permitido en sesiones.
-- El rol labcontrol_app debe existir (scripts/postgres/setup-native.sql).
-- ============================================================================

GRANT USAGE ON SCHEMA "public" TO "labcontrol_app";

GRANT SELECT, INSERT, UPDATE ON
    "usuarios", "grupos", "matriculas", "categorias", "equipos",
    "solicitudes", "solicitud_detalles", "prestamos", "prestamo_detalles",
    "incidencias", "parametros"
    TO "labcontrol_app";

GRANT SELECT, INSERT ON "movimientos" TO "labcontrol_app";
REVOKE UPDATE, DELETE ON "movimientos" FROM "labcontrol_app";

GRANT SELECT, INSERT, UPDATE, DELETE ON "sesiones" TO "labcontrol_app";
