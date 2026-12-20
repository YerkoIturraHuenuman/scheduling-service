import { EntradaListaEspera } from '../../domain/entities/entrada-lista-espera';
import { CriterioCandidatos, ListaEsperaRepositoryPort } from '../../domain/ports/lista-espera-repository.port';
import { BuscarCandidatosParaCupoUseCase } from './buscar-candidatos-para-cupo.use-case';

const entrada = (pacienteId: string, prioridad: EntradaListaEspera['prioridad'], fecha: string): EntradaListaEspera => ({
  id: 1, pacienteId, tipoIdentificador: 7, especialidadCodigo: 3, centroId: 'CEN-01', prioridad, fechaIngreso: fecha,
});

class RepoFake extends ListaEsperaRepositoryPort {
  criterio?: CriterioCandidatos;
  limite?: number;
  async buscarCandidatos(c: CriterioCandidatos, limite: number) {
    this.criterio = c;
    this.limite = limite;
    return [entrada('PAC-022', 'Alta', '2026-11-28'), entrada('PAC-014', 'Alta', '2026-12-01')];
  }
  async contarElegibles() {
    return 3;
  }
  async buscarOmitidosPorConflicto() {
    return [{ ...entrada('PAC-060', 'Alta', '2026-11-01'), citaId: 'CIT-0086', citaInicio: new Date('2026-12-17T10:00:00Z') }];
  }
  async listar() {
    return { items: [], total: 0 };
  }
  async marcarAsignada() {}
}

describe('BuscarCandidatosParaCupoUseCase', () => {
  const input = { centroId: 'CEN-01', especialidadCodigo: 3, inicio: new Date('2026-12-17T10:00:00Z'), fin: new Date('2026-12-17T10:30:00Z') };

  it('numera a los candidatos y explica cada posición', async () => {
    const res = await new BuscarCandidatosParaCupoUseCase(new RepoFake()).execute(input);
    expect(res.candidatos.map((c) => [c.posicion, c.pacienteId])).toEqual([[1, 'PAC-022'], [2, 'PAC-014']]);
    expect(res.candidatos[0].motivo).toContain('Prioridad Alta');
    expect(res.totalElegibles).toBe(3);
  });

  it('R4: informa a quién se salta y por qué', async () => {
    const res = await new BuscarCandidatosParaCupoUseCase(new RepoFake()).execute(input);
    expect(res.omitidos[0]).toMatchObject({ pacienteId: 'PAC-060' });
    expect(res.omitidos[0].motivo).toContain('CIT-0086');
    expect(res.omitidos[0].motivo).toContain('10:00');
  });

  it('acota el límite pedido (1 a 50) para no traer listas enormes', async () => {
    const repo = new RepoFake();
    const uc = new BuscarCandidatosParaCupoUseCase(repo);
    await uc.execute({ ...input, limite: 5000 });
    expect(repo.limite).toBe(50);
    await uc.execute({ ...input, limite: 0 });
    expect(repo.limite).toBe(1);
  });

  it('pasa los pacientes ya ofrecidos como excluidos', async () => {
    const repo = new RepoFake();
    await new BuscarCandidatosParaCupoUseCase(repo).execute({ ...input, excluirPacienteIds: ['PAC-022'] });
    expect(repo.criterio?.excluirPacienteIds).toEqual(['PAC-022']);
  });
});
