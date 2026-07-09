import { CertificationStatus, GuideDocumentType, ServiceStatus } from '../models/domain.models';

/**
 * Valores de respaldo para el formulario de perfil cuando los catalogos de la
 * API no estan disponibles. Coinciden con el seed oficial de guiasgo-api.
 */
export const FALLBACK_CITIES = [
  'Bogota',
  'Medellin',
  'Cartagena',
  'Santa Marta',
  'Cali',
  'San Andres',
  'Villa de Leyva',
  'Eje Cafetero',
];

export const FALLBACK_LANGUAGES = ['Espanol', 'Ingles', 'Frances', 'Portugues'];

export const FALLBACK_SPECIALTIES = [
  'Historia',
  'Naturaleza',
  'Gastronomia',
  'Cafe',
  'Aventura',
];

export interface DocumentTypeDef {
  type: GuideDocumentType;
  label: string;
  hint: string;
  required: boolean;
  /** Pide numero de documento (cedula, tarjeta, RNT...). */
  needsNumber?: boolean;
  /** Pide fecha de vencimiento. */
  canExpire?: boolean;
  /** Tipos de archivo aceptados por el input. */
  accept: string;
}

const FILE_ANY = 'application/pdf,image/jpeg,image/png';
const FILE_IMAGE = 'image/jpeg,image/png';

/** Documentos obligatorios para activar la disponibilidad. */
export const REQUIRED_DOCUMENTS: DocumentTypeDef[] = [
  {
    type: 'id_document',
    label: 'Documento de identidad',
    hint: 'Cedula o pasaporte vigente, legible por ambas caras.',
    required: true,
    needsNumber: true,
    accept: FILE_ANY,
  },
  {
    type: 'professional_card',
    label: 'Tarjeta profesional de guia',
    hint: 'Tarjeta o acreditacion oficial que te habilita como guia.',
    required: true,
    needsNumber: true,
    canExpire: true,
    accept: FILE_ANY,
  },
  {
    type: 'profile_photo',
    label: 'Foto de perfil',
    hint: 'Foto reciente, con buena luz y tu rostro visible (JPG o PNG).',
    required: true,
    accept: FILE_IMAGE,
  },
  {
    type: 'terms_acceptance',
    label: 'Aceptacion de terminos',
    hint: 'Acepta los terminos y condiciones para socios de GuiasGo.',
    required: true,
    accept: '',
  },
];

/** Documentos opcionales que fortalecen el perfil. */
export const OPTIONAL_DOCUMENTS: DocumentTypeDef[] = [
  {
    type: 'rnt',
    label: 'RNT',
    hint: 'Registro Nacional de Turismo vigente.',
    required: false,
    needsNumber: true,
    canExpire: true,
    accept: FILE_ANY,
  },
  {
    type: 'rut',
    label: 'RUT',
    hint: 'Registro Unico Tributario.',
    required: false,
    needsNumber: true,
    accept: FILE_ANY,
  },
  {
    type: 'language_cert',
    label: 'Certificacion de idiomas',
    hint: 'Certificado que respalde los idiomas que ofreces.',
    required: false,
    accept: FILE_ANY,
  },
  {
    type: 'first_aid',
    label: 'Primeros auxilios',
    hint: 'Curso o certificado de primeros auxilios.',
    required: false,
    canExpire: true,
    accept: FILE_ANY,
  },
  {
    type: 'specialty_cert',
    label: 'Certificacion de especialidad',
    hint: 'Certificaciones de tu especialidad turistica (historia, aventura...).',
    required: false,
    accept: FILE_ANY,
  },
];

export const ALL_DOCUMENT_DEFS: DocumentTypeDef[] = [
  ...REQUIRED_DOCUMENTS,
  ...OPTIONAL_DOCUMENTS,
];

export const CERTIFICATION_STATUS_LABELS: Record<CertificationStatus, string> = {
  pending: 'Pendiente',
  approved: 'Aprobado',
  rejected: 'Rechazado',
};

export const VERIFICATION_STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  in_review: 'En revision',
  approved: 'Aprobado',
  rejected: 'Rechazado',
  suspended: 'Suspendido',
};

export const SERVICE_STATUS_LABELS: Record<ServiceStatus, string> = {
  requested: 'Solicitado',
  accepted: 'Aceptado',
  guide_on_way: 'Guia en camino',
  meeting_point: 'Punto de encuentro',
  in_progress: 'En recorrido',
  completed: 'Completado',
  cancelled_by_tourist: 'Cancelado por turista',
  cancelled_by_guide: 'Cancelado por guia',
  rejected_by_guide: 'Rechazado por guia',
  expired: 'Expirado',
  reported: 'Reportado',
};
