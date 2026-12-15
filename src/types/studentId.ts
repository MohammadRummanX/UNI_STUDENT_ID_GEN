export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | '';

export type PdfLayoutMode = 'a4-sheet' | 'two-page-card';

export type CardPreviewMode = 'both' | 'front' | 'back';

export type CardOrientation = 'landscape' | 'portrait';

export type CardDesignTemplate = 'classic' | 'modern' | 'minimal';

export interface UniversityProfile {
  name: string;
  shortName: string;
  logoDataUrl: string;
  address: string;
  phone: string;
  email: string;
  website: string;
}

export interface CardDesignOptions {
  orientation: CardOrientation;
  template: CardDesignTemplate;
  accentColor: string;
  showQrCode: boolean;
  showBarcode: boolean;
}

export interface StudentCardData {
  fullName: string;
  studentId: string;
  program: string;
  school: string;
  academicTerm: string;
  academicYear: string;
  issueDate: string; // YYYY-MM-DD
  expirationDate: string; // YYYY-MM-DD
  bloodGroup: BloodGroup;
  dateOfBirth: string; // YYYY-MM-DD
  emergencyPhone: string;
  photoDataUrl: string;
  photoZoom: number; // 1 to 1.8
  photoOffsetY: number; // -25 to 25 (%)
  isSamplePhoto: boolean;
  university: UniversityProfile;
  design: CardDesignOptions;
}

export interface EnrollmentCriterionStatus {
  valid: boolean;
  label: string;
  detail: string;
}

export interface EnrollmentValidationResult {
  isProofValid: boolean;
  isCardReady: boolean;
  missingFields: string[];
  academicTermCheck: EnrollmentCriterionStatus;
  issueDateCheck: EnrollmentCriterionStatus;
  expirationDateCheck: EnrollmentCriterionStatus;
  daysSinceIssue: number | null;
  daysUntilExpiry: number | null;
}

export const DEFAULT_EDU_LOGO_URL = '/assets/aistudio/image_0e62d23a.png';

export const ACCENT_PRESETS = [
  { label: 'Crimson', hex: '#6F0D32' },
  { label: 'Navy', hex: '#1B365D' },
  { label: 'Forest', hex: '#164E3B' },
  { label: 'Slate', hex: '#27272A' },
  { label: 'Indigo', hex: '#3730A3' },
] as const;

export const CARD_TEMPLATES: ReadonlyArray<{
  id: CardDesignTemplate;
  name: string;
  summary: string;
}> = [
  { id: 'classic', name: 'Classic Crest', summary: 'Clean white header with accent rule' },
  { id: 'modern', name: 'Modern Band', summary: 'Solid colored header banner' },
  { id: 'minimal', name: 'Minimal Edge', summary: 'Architectural frame & side stripe' },
];

export const BLOOD_GROUPS: BloodGroup[] = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-', ''];
