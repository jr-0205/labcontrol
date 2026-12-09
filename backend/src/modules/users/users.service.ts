import { Prisma } from '@prisma/client';
import type {
  CreateGroupInput,
  CreateUserInput,
  ListUsersQuery,
  UpdateGroupStudentsInput,
  UpdateUserInput,
} from '@labcontrol/contracts';
import { AppError, NotFoundError } from '../../shared/errors/app-error.js';
import { mapPrismaError } from '../../shared/errors/prisma.js';
import { hashPassword } from '../../shared/auth/password.js';
import type { AuthContext } from '../../shared/auth/context.js';
import type { AppServices } from '../../shared/services.js';

const SAFE_USER = {
  id: true,
  nombre: true,
  email: true,
  rol: true,
  activo: true,
} as const;

export async function listUsers(services: AppServices, query: ListUsersQuery) {
  const where: Prisma.UsuarioWhereInput = {};
  if (query.rol) {
    where.rol = query.rol;
  }
  if (query.activo) {
    where.activo = query.activo === 'true';
  }
  if (query.q) {
    where.OR = [
      { nombre: { contains: query.q, mode: 'insensitive' } },
      { email: { contains: query.q, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    services.prisma.usuario.findMany({
      where,
      select: SAFE_USER,
      orderBy: { nombre: 'asc' },
      take: query.limit ?? 50,
      skip: query.offset ?? 0,
    }),
    services.prisma.usuario.count({ where }),
  ]);

  return { items, total };
}

export async function createUser(services: AppServices, input: CreateUserInput) {
  const passwordHash = await hashPassword(input.password);
  try {
    return await services.prisma.usuario.create({
      data: {
        nombre: input.nombre,
        email: input.email,
        rol: input.rol,
        passwordHash,
        activo: input.activo ?? true,
      },
      select: SAFE_USER,
    });
  } catch (error) {
    mapPrismaError(error);
  }
}

export async function updateUser(
  services: AppServices,
  userId: string,
  input: UpdateUserInput
) {
  const data: Prisma.UsuarioUpdateInput = {};
  if (input.nombre !== undefined) {
    data.nombre = input.nombre;
  }
  if (input.rol !== undefined) {
    data.rol = input.rol;
  }
  if (input.activo !== undefined) {
    data.activo = input.activo;
  }

  try {
    return await services.prisma.$transaction(async (tx) => {
      const updated = await tx.usuario.update({
        where: { id: userId },
        data,
        select: SAFE_USER,
      });
      if (input.activo === false) {
        await tx.sesion.deleteMany({ where: { usuarioId: userId } });
      }
      return updated;
    });
  } catch (error) {
    mapPrismaError(error);
  }
}

export async function listGroups(services: AppServices, auth: AuthContext) {
  const where: Prisma.GrupoWhereInput =
    auth.user.rol === 'ADMIN' ? {} : { docenteId: auth.user.id };

  const groups = await services.prisma.grupo.findMany({
    where,
    include: {
      docente: { select: SAFE_USER },
      _count: { select: { matriculas: true } },
    },
    orderBy: { nombre: 'asc' },
  });

  return groups.map((group) => ({
    id: group.id,
    nombre: group.nombre,
    activo: group.activo,
    docente: group.docente,
    totalAlumnos: group._count.matriculas,
  }));
}

export async function createGroup(services: AppServices, input: CreateGroupInput) {
  const docente = await services.prisma.usuario.findUnique({
    where: { id: input.docenteId },
    select: { id: true, rol: true, activo: true },
  });

  if (!docente || docente.rol !== 'DOCENTE') {
    throw new AppError(
      422,
      'BUSINESS_RULE_VIOLATION',
      'El usuario asignado debe existir y tener rol DOCENTE.'
    );
  }
  if (!docente.activo) {
    throw new AppError(422, 'BUSINESS_RULE_VIOLATION', 'El docente está desactivado.');
  }

  try {
    const group = await services.prisma.grupo.create({
      data: { nombre: input.nombre, docenteId: input.docenteId },
      include: {
        docente: { select: SAFE_USER },
        _count: { select: { matriculas: true } },
      },
    });
    return {
      id: group.id,
      nombre: group.nombre,
      activo: group.activo,
      docente: group.docente,
      totalAlumnos: group._count.matriculas,
    };
  } catch (error) {
    mapPrismaError(error);
  }
}

export async function updateGroupStudents(
  services: AppServices,
  groupId: string,
  input: UpdateGroupStudentsInput
) {
  const group = await services.prisma.grupo.findUnique({ where: { id: groupId } });
  if (!group) {
    throw new NotFoundError('El grupo no existe.');
  }

  const alumnoIds = [...new Set(input.alumnoIds)];

  if (alumnoIds.length > 0) {
    const alumnos = await services.prisma.usuario.findMany({
      where: { id: { in: alumnoIds }, rol: 'ALUMNO', activo: true },
      select: { id: true },
    });
    if (alumnos.length !== alumnoIds.length) {
      throw new AppError(
        422,
        'BUSINESS_RULE_VIOLATION',
        'Todos los alumnos deben existir, estar activos y tener rol ALUMNO.'
      );
    }
  }

  await services.prisma.$transaction(async (tx) => {
    if (alumnoIds.length === 0) {
      await tx.matricula.deleteMany({ where: { grupoId: groupId } });
    } else {
      await tx.matricula.deleteMany({
        where: { grupoId: groupId, alumnoId: { notIn: alumnoIds } },
      });
      await tx.matricula.createMany({
        data: alumnoIds.map((alumnoId) => ({ grupoId: groupId, alumnoId })),
        skipDuplicates: true,
      });
    }
  });

  const total = await services.prisma.matricula.count({ where: { grupoId: groupId } });
  return { id: group.id, nombre: group.nombre, totalAlumnos: total };
}
