import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'socio' | 'consultante';
export type PackTier = 'ninguno' | 'basico' | 'educativo' | 'integral';
export type ResourcePackTier = 'ninguno' | 'basico' | 'educativo' | 'integral';
export type UserStatus = 'activo' | 'baja';
export type NoticesPreference = 'si' | 'no' | 'pendiente';

export interface UsuarioDoc {
  id: string;
  correo: string;
  rol: 'socio' | 'consultante';
  pack: PackTier;
  recursosIndividuales: string[];
  matricula: string;
  matriculaVerificada: boolean;
  pagadoHasta: string;
  pagadoHastaTs: Timestamp | null;
  estado: UserStatus;
  aceptaAvisos: NoticesPreference;
  aceptaAvisosFecha: string | null;
  aceptoAvisoLegal: boolean;
  aceptoAvisoLegalFecha: string | null;
  socioEmail: string;
  socioDocId: string;
  infografiasElegidas: string[];
  periodoSeleccion: string;
  creadoEn?: Timestamp;
  actualizadoEn?: Timestamp;
}

export interface RecursoDoc {
  id: string;
  titulo: string;
  pack: ResourcePackTier;
  recursoIndividual?: boolean;
  imagenBase64: string;
  tamanoBytes: number;
  creadoPor: string;
  creadoEn?: Timestamp;
  actualizadoEn?: Timestamp;
}
