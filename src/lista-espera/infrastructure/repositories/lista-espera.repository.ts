import { Injectable } from '@nestjs/common';
import { toLocalDate } from '@/shared/application/dto/local-time';
import { DbService } from '@/shared/infrastructure/database/prisma/db.service';
import type { ListaEspera as FilaListaEspera, Prisma } from '@/shared/infrastructure/database/prisma/generated/client';
import { EntradaListaEspera } from '../../domain/entities/entrada-lista-espera';
import { CriterioCandidatos, ListaEsperaRepositoryPort } from '../../domain/ports/lista-espera-repository.port';

/** R3: prioridad (Alta, Media, Baja) y luego la fecha de ingreso más antigua. Lo resuelve la base con lista_espera_orden_idx. */
const ORDEN: Prisma.ListaEsperaOrderByWithRelationInput[] = [
  { prioridadRank: 'asc' },
  { fechaIngreso: 'asc' },
  { pacienteId: 'asc' },
];

const mapear = (r: FilaListaEspera): EntradaListaEspera => ({
  id: Number(r.id),
  pacienteId: r.pacienteId,
  tipoIdentificador: r.tipoIdentificador,
  especialidadCodigo: r.especialidadCodigo,
  centroId: r.centroId,
  prioridad: r.prioridad as EntradaListaEspera['prioridad'],
  fechaIngreso: toLocalDate(r.fechaIngreso),
});

interface CitaEnConflicto {
  citaId: string;
  citaInicio: Date;
}

@Injectable()
export class ListaEsperaRepository extends ListaEsperaRepositoryPort {
  constructor(private readonly db: DbService) {
    super();
  }

  /**
   * R4: quien ya tiene otra cita (no cancelada) que se cruza con el cupo. Son pocas personas (las citas de esa hora),
   * así la lista de espera se ordena y se limita en la base sin traer a todos.
   */
  private async conflictos(c: CriterioCandidatos): Promise<Map<string, CitaEnConflicto>> {
    const citas = await this.db.client.cita.findMany({
      where: { estado: { not: 'cancelada' }, inicio: { lt: c.fin }, fin: { gt: c.inicio } },
      select: { id: true, pacienteId: true, inicio: true },
      orderBy: { inicio: 'asc' },
    });
    const porPaciente = new Map<string, CitaEnConflicto>();
    for (const cita of citas) {
      if (!porPaciente.has(cita.pacienteId)) porPaciente.set(cita.pacienteId, { citaId: cita.id, citaInicio: cita.inicio });
    }
    return porPaciente;
  }

  private base(c: CriterioCandidatos): Prisma.ListaEsperaWhereInput {
    return { centroId: c.centroId, especialidadCodigo: c.especialidadCodigo, estado: 'activa' };
  }

  async buscarCandidatos(criterio: CriterioCandidatos, limite: number): Promise<EntradaListaEspera[]> {
    const conflictos = await this.conflictos(criterio);
    const filas = await this.db.client.listaEspera.findMany({
      where: { ...this.base(criterio), pacienteId: { notIn: [...criterio.excluirPacienteIds, ...conflictos.keys()] } },
      orderBy: ORDEN,
      take: limite,
    });
    return filas.map(mapear);
  }

  async contarElegibles(criterio: CriterioCandidatos): Promise<number> {
    const conflictos = await this.conflictos(criterio);
    return this.db.client.listaEspera.count({
      where: { ...this.base(criterio), pacienteId: { notIn: [...criterio.excluirPacienteIds, ...conflictos.keys()] } },
    });
  }

  async buscarOmitidosPorConflicto(criterio: CriterioCandidatos, limite: number) {
    const conflictos = await this.conflictos(criterio);
    if (conflictos.size === 0) return [];
    const filas = await this.db.client.listaEspera.findMany({
      where: {
        ...this.base(criterio),
        pacienteId: { in: [...conflictos.keys()], notIn: criterio.excluirPacienteIds },
      },
      orderBy: ORDEN,
      take: limite,
    });
    return filas.map((f) => ({ ...mapear(f), ...conflictos.get(f.pacienteId)! }));
  }

  async listar(
    filtro: { centroId: string; especialidadCodigo?: number },
    limite: number,
    desplazamiento: number,
  ): Promise<{ items: EntradaListaEspera[]; total: number }> {
    const where: Prisma.ListaEsperaWhereInput = {
      centroId: filtro.centroId,
      estado: 'activa',
      ...(filtro.especialidadCodigo && { especialidadCodigo: filtro.especialidadCodigo }),
    };
    const [filas, total] = await Promise.all([
      this.db.client.listaEspera.findMany({
        where,
        orderBy: [{ especialidadCodigo: 'asc' }, ...ORDEN],
        take: limite,
        skip: desplazamiento,
      }),
      this.db.client.listaEspera.count({ where }),
    ]);
    return { items: filas.map(mapear), total };
  }

  async marcarAsignada(pacienteId: string, centroId: string, especialidadCodigo: number): Promise<void> {
    await this.db.client.listaEspera.updateMany({
      where: { pacienteId, centroId, especialidadCodigo, estado: 'activa' },
      data: { estado: 'asignada' },
    });
  }
}
