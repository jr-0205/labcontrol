import { Prisma, type Categoria, type Equipo } from '@prisma/client';
import type {
  CreateCategoryInput,
  CreateEquipmentInput,
  ListEquipmentQuery,
  UpdateCategoryInput,
  UpdateEquipmentInput,
} from '@labcontrol/contracts';
import { AppError, ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import { mapPrismaError } from '../../shared/errors/prisma.js';
import type { AppServices } from '../../shared/services.js';
import { recordMovement } from '../history/record-movement.js';

function toCategoryDto(categoria: Categoria) {
  return {
    id: categoria.id,
    nombre: categoria.nombre,
    descripcion: categoria.descripcion,
    activo: categoria.activo,
  };
}

function toEquipmentDto(equipo: Equipo) {
  return {
    id: equipo.id,
    codigoInventario: equipo.codigoInventario,
    nombre: equipo.nombre,
    descripcion: equipo.descripcion,
    categoriaId: equipo.categoriaId,
    estado: equipo.estado,
    activo: equipo.activo,
    motivoBaja: equipo.motivoBaja,
  };
}

export async function listCategories(services: AppServices) {
  const categorias = await services.prisma.categoria.findMany({
    where: { activo: true },
    orderBy: { nombre: 'asc' },
  });
  return categorias.map(toCategoryDto);
}

export async function createCategory(services: AppServices, input: CreateCategoryInput) {
  try {
    const categoria = await services.prisma.categoria.create({
      data: { nombre: input.nombre, descripcion: input.descripcion ?? null },
    });
    return toCategoryDto(categoria);
  } catch (error) {
    mapPrismaError(error);
  }
}

export async function updateCategory(
  services: AppServices,
  categoryId: string,
  input: UpdateCategoryInput
) {
  const data: Prisma.CategoriaUpdateInput = {};
  if (input.nombre !== undefined) {
    data.nombre = input.nombre;
  }
  if (input.descripcion !== undefined) {
    data.descripcion = input.descripcion;
  }
  if (input.activo !== undefined) {
    data.activo = input.activo;
  }

  try {
    const categoria = await services.prisma.categoria.update({
      where: { id: categoryId },
      data,
    });
    return toCategoryDto(categoria);
  } catch (error) {
    mapPrismaError(error);
  }
}

export async function listEquipment(services: AppServices, query: ListEquipmentQuery) {
  const where: Prisma.EquipoWhereInput = {};
  if (query.q) {
    where.OR = [
      { nombre: { contains: query.q, mode: 'insensitive' } },
      { codigoInventario: { contains: query.q, mode: 'insensitive' } },
    ];
  }
  if (query.categoriaId) {
    where.categoriaId = query.categoriaId;
  }
  if (query.onlyAvailable === 'true') {
    where.estado = 'DISPONIBLE';
    where.activo = true;
  } else if (query.estado) {
    where.estado = query.estado;
  }

  const [items, total] = await Promise.all([
    services.prisma.equipo.findMany({
      where,
      orderBy: { nombre: 'asc' },
      take: query.limit ?? 100,
      skip: query.offset ?? 0,
    }),
    services.prisma.equipo.count({ where }),
  ]);

  return { items: items.map(toEquipmentDto), total };
}

export async function getEquipment(services: AppServices, equipmentId: string) {
  const equipo = await services.prisma.equipo.findUnique({ where: { id: equipmentId } });
  if (!equipo) {
    throw new NotFoundError('El equipo no existe.');
  }
  return toEquipmentDto(equipo);
}

export async function createEquipment(
  services: AppServices,
  userId: string,
  input: CreateEquipmentInput
) {
  const categoria = await services.prisma.categoria.findUnique({
    where: { id: input.categoriaId },
    select: { id: true },
  });
  if (!categoria) {
    throw new AppError(422, 'BUSINESS_RULE_VIOLATION', 'La categoría indicada no existe.');
  }

  try {
    return await services.uow.run(async (tx) => {
      const equipo = await tx.equipo.create({
        data: {
          codigoInventario: input.codigoInventario,
          nombre: input.nombre,
          descripcion: input.descripcion ?? null,
          categoriaId: input.categoriaId,
        },
      });
      await recordMovement(tx, {
        entidad: 'EQUIPO',
        entidadId: equipo.id,
        estadoNuevo: 'DISPONIBLE',
        usuarioId: userId,
        observacion: 'Alta de equipo',
      });
      return toEquipmentDto(equipo);
    });
  } catch (error) {
    mapPrismaError(error);
  }
}

export async function updateEquipment(
  services: AppServices,
  equipmentId: string,
  input: UpdateEquipmentInput
) {
  if (input.categoriaId) {
    const categoria = await services.prisma.categoria.findUnique({
      where: { id: input.categoriaId },
      select: { id: true },
    });
    if (!categoria) {
      throw new AppError(422, 'BUSINESS_RULE_VIOLATION', 'La categoría indicada no existe.');
    }
  }

  const data: Prisma.EquipoUpdateInput = {};
  if (input.nombre !== undefined) {
    data.nombre = input.nombre;
  }
  if (input.descripcion !== undefined) {
    data.descripcion = input.descripcion;
  }
  if (input.categoriaId !== undefined) {
    data.categoria = { connect: { id: input.categoriaId } };
  }

  try {
    const equipo = await services.prisma.equipo.update({ where: { id: equipmentId }, data });
    return toEquipmentDto(equipo);
  } catch (error) {
    mapPrismaError(error);
  }
}

export async function decommissionEquipment(
  services: AppServices,
  userId: string,
  equipmentId: string,
  motivo: string
) {
  const equipo = await services.prisma.equipo.findUnique({ where: { id: equipmentId } });
  if (!equipo) {
    throw new NotFoundError('El equipo no existe.');
  }
  if (equipo.estado === 'PRESTADO') {
    throw new ConflictError(
      'No se puede dar de baja un equipo que está prestado.',
      'CONFLICT_ACTIVE_LOAN'
    );
  }
  if (equipo.estado === 'BAJA') {
    throw new ConflictError('El equipo ya está dado de baja.', 'CONFLICT_STATE');
  }

  return services.uow.run(async (tx) => {
    const updated = await tx.equipo.update({
      where: { id: equipmentId },
      data: { estado: 'BAJA', activo: false, motivoBaja: motivo },
    });
    await recordMovement(tx, {
      entidad: 'EQUIPO',
      entidadId: equipmentId,
      estadoAnterior: equipo.estado,
      estadoNuevo: 'BAJA',
      usuarioId: userId,
      observacion: motivo,
    });
    return toEquipmentDto(updated);
  });
}
