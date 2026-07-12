export type UserRole = 'tourist' | 'guide' | 'admin' | 'support';

export type AccountStatus = 'active' | 'pending' | 'suspended';

export type CertificationStatus = 'pending' | 'approved' | 'rejected';

export type GuideVerificationStatus = 'pending' | 'in_review' | 'approved' | 'rejected';

export type ServiceStatus =
  | 'requested'
  | 'accepted'
  | 'guide_on_way'
  | 'meeting_point'
  | 'in_progress'
  | 'completed'
  | 'cancelled_by_tourist'
  | 'cancelled_by_guide'
  | 'rejected_by_guide'
  | 'expired'
  | 'reported';

export type PricingMode = 'hourly' | 'route';

export interface User {
  id: string;
  fullName: string;
  firstName?: string | null;
  middleName?: string | null;
  firstLastName?: string | null;
  secondLastName?: string | null;
  email: string;
  phone: string | null;
  phoneCountryCode?: string | null;
  phoneNumber?: string | null;
  role?: UserRole;
  roles?: UserRole[];
  activeRole?: UserRole | null;
  photoUrl: string | null;
  createdAt: string;
  updatedAt?: string;
  status: AccountStatus;
}

export interface GuideProfile {
  id: string;
  userId: string;
  fullName: string | null;
  photoUrl: string | null;
  bio: string;
  city: string;
  languages: string[];
  specialties: string[];
  hourlyRate: number;
  supportsHourly?: boolean;
  supportsRoute?: boolean;
  rating: number;
  reviewCount: number;
  isAvailable: boolean;
  isVerified: boolean;
  verificationStatus: string;
  yearsExperience: number;
  latitude: number | null;
  longitude: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export type GuideDocumentType =
  | 'id_document'
  | 'professional_card'
  | 'profile_photo'
  | 'terms_acceptance'
  | 'rnt'
  | 'rut'
  | 'language_cert'
  | 'first_aid'
  | 'specialty_cert'
  | 'other';

export interface GuideCertification {
  id: string;
  guideId: string;
  type: string;
  documentType: GuideDocumentType;
  isRequired: boolean;
  documentNumber: string | null;
  expiresAt: string | null;
  documentUrl: string | null;
  fileUrl: string | null;
  status: CertificationStatus;
  issuedBy: string | null;
  issuedAt: string | null;
  reviewedById?: string | null;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceRequest {
  id: string;
  touristId: string;
  guideId: string | null;
  guideName: string | null;
  experienceId?: string | null;
  city: string;
  meetingPoint: string;
  scheduledAt?: string | null;
  requestedAt: string;
  status: ServiceStatus;
  pricingMode?: PricingMode;
  estimatedDurationHours?: number | null;
  routeTitle?: string | null;
  estimatedPrice: number;
  notes: string | null;
  expiresAt?: string;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  cancelledAt?: string | null;
  completedAt?: string | null;
  cancellationReason?: string | null;
  cancellationNotes?: string | null;
  rejectionReason?: string | null;
  matchingStatus?: string | null;
  currentAttemptExpiresAt?: string | null;
  candidateCount?: number;
  offeredCount?: number;
  currentRank?: number | null;
  /* Llegada verificada (GPS + PIN). El PIN solo lo ve el turista. */
  meetingLatitude?: number | null;
  meetingLongitude?: number | null;
  arrivalVerifiedAt?: string | null;
  arrivalVerificationMethod?: string | null;
  arrivalDistanceMeters?: number | null;
  /** Parada actual (1..n) de la ruta de la experiencia durante el recorrido. */
  currentStopOrder?: number | null;
  /** Preparado para pagos futuros; sin cobro real en esta fase. */
  paymentStatus?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Mensaje rapido operativo (catalogo cerrado, sin chat libre). */
export interface ServiceMessage {
  id: string;
  serviceId: string;
  senderId: string;
  senderRole: 'tourist' | 'guide';
  code: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

/** Datos que el socio envia para verificar su llegada al punto. */
export interface VerifyArrivalPayload {
  code: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
}
