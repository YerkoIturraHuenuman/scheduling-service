export type RolUsuario = 'secretaria' | 'jefa';

/** Sin login real (fuera de alcance): se elige el usuario desde una lista. */
export interface Usuario {
  id: string;
  nombre: string;
  rol: RolUsuario;
  centroId: string;
}
