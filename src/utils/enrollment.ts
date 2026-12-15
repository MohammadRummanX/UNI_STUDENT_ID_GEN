import {
  DEFAULT_EDU_LOGO_URL,
  type EnrollmentValidationResult,
  type StudentCardData,
} from '../types/studentId';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Parses a YYYY-MM-DD date string strictly into a UTC midnight Date.
 * Returns null if format or calendar date is invalid.
 */
export function parseIsoDate(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return null;
  }
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

/**
 * Formats a Date into YYYY-MM-DD in local calendar time.
 */
export function toIsoDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns local calendar date normalized to UTC midnight for day-diff math.
 */
export function toUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

/**
 * Formats YYYY-MM-DD as "15 Dec 2026" for card display.
 */
export function formatCardDate(dateStr: string): string {
  const dt = parseIsoDate(dateStr);
  if (!dt) return dateStr || '—';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(dt.getUTCDate()).padStart(2, '0');
  const month = months[dt.getUTCMonth()];
  const year = dt.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Determines the trimester label and academic year for a given date.
 */
export function getCurrentTermDefaults(referenceDate: Date = new Date()): {
  academicTerm: string;
  academicYear: string;
  issueDate: string;
  expirationDate: string;
} {
  const month = referenceDate.getMonth() + 1;
  const year = referenceDate.getFullYear();

  let term = 'Fall';
  if (month >= 1 && month <= 4) {
    term = 'Spring';
  } else if (month >= 5 && month <= 8) {
    term = 'Summer';
  }

  const academicYear = month >= 9 ? `${year}–${year + 1}` : `${year - 1}–${year}`;

  const issue = new Date(referenceDate);
  issue.setDate(issue.getDate() - 5);

  const expiry = new Date(referenceDate);
  expiry.setFullYear(expiry.getFullYear() + 1);

  return {
    academicTerm: `${term} ${year}`,
    academicYear,
    issueDate: toIsoDateString(issue),
    expirationDate: toIsoDateString(expiry),
  };
}

/**
 * Validates whether academicYear or academicTerm reflects the current year/term.
 */
export function isCurrentTermOrYearValid(
  academicTerm: string,
  academicYear: string,
  referenceDate: Date = new Date()
): boolean {
  const currentYear = referenceDate.getFullYear();
  const combined = `${academicTerm} ${academicYear}`.trim();
  if (!combined) return false;
  return combined.includes(String(currentYear));
}

/**
 * Darkens or lightens a hex color by a percentage (-100 to 100) for cohesive borders/accents.
 */
export function shiftHexLuminance(hex: string, percent: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#4F0722';
  const num = parseInt(clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((num >> 16) & 0xff) + (255 * percent) / 100);
  const g = clamp(((num >> 8) & 0xff) + (255 * percent) / 100);
  const b = clamp((num & 0xff) + (255 * percent) / 100);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Evaluates all three Proof of Current Enrollment criteria plus required card fields.
 */
export function validateStudentCard(
  data: StudentCardData,
  referenceDate: Date = new Date()
): EnrollmentValidationResult {
  const todayUtc = toUtcDay(referenceDate);

  const hasTerm = data.academicTerm.trim().length > 0 || data.academicYear.trim().length > 0;
  const termValid = isCurrentTermOrYearValid(data.academicTerm, data.academicYear, referenceDate);
  const academicTermCheck = {
    valid: termValid,
    label: 'Current academic year / term',
    detail: !hasTerm
      ? 'Enter an active academic term or year.'
      : termValid
        ? `${data.academicTerm || data.academicYear} (${data.academicYear || 'Current cycle'})`
        : `Must reference the current ${referenceDate.getFullYear()} academic year or term.`,
  };

  const parsedIssue = parseIsoDate(data.issueDate);
  let daysSinceIssue: number | null = null;
  let issueValid = false;
  let issueDetail = 'Enter a valid issue date.';

  if (parsedIssue) {
    daysSinceIssue = Math.round((todayUtc.getTime() - parsedIssue.getTime()) / MS_PER_DAY);
    if (daysSinceIssue < 0) {
      issueValid = false;
      issueDetail = `Issue date is ${Math.abs(daysSinceIssue)} day(s) in the future.`;
    } else if (daysSinceIssue <= 90) {
      issueValid = true;
      issueDetail =
        daysSinceIssue === 0
          ? 'Issued today (within 90-day window).'
          : `Issued ${daysSinceIssue} day${daysSinceIssue === 1 ? '' : 's'} ago (within 90 days).`;
    } else {
      issueValid = false;
      issueDetail = `Issued ${daysSinceIssue} days ago (exceeds 90-day window).`;
    }
  }

  const issueDateCheck = {
    valid: issueValid,
    label: 'Issue date within last 90 days',
    detail: issueDetail,
  };

  const parsedExpiry = parseIsoDate(data.expirationDate);
  let daysUntilExpiry: number | null = null;
  let expiryValid = false;
  let expiryDetail = 'Enter a valid expiration date.';

  if (parsedExpiry) {
    daysUntilExpiry = Math.round((parsedExpiry.getTime() - todayUtc.getTime()) / MS_PER_DAY);
    if (daysUntilExpiry >= 0) {
      expiryValid = true;
      expiryDetail =
        daysUntilExpiry === 0
          ? 'Expires today (still active).'
          : `Active for ${daysUntilExpiry} more day${daysUntilExpiry === 1 ? '' : 's'}.`;
    } else {
      expiryValid = false;
      expiryDetail = `Expired ${Math.abs(daysUntilExpiry)} day${Math.abs(daysUntilExpiry) === 1 ? '' : 's'} ago.`;
    }
  }

  const expirationDateCheck = {
    valid: expiryValid,
    label: 'Unexpired card validity date',
    detail: expiryDetail,
  };

  const isProofValid = academicTermCheck.valid || issueDateCheck.valid || expirationDateCheck.valid;

  const missingFields: string[] = [];
  if (!data.university.name.trim()) missingFields.push('University name');
  if (!data.fullName.trim()) missingFields.push('Full name');
  if (!data.studentId.trim()) missingFields.push('Student ID');
  if (!data.program.trim()) missingFields.push('Program / Department');
  if (!data.photoDataUrl) missingFields.push('Student image');

  return {
    isProofValid,
    isCardReady: isProofValid && missingFields.length === 0,
    missingFields,
    academicTermCheck,
    issueDateCheck,
    expirationDateCheck,
    daysSinceIssue,
    daysUntilExpiry,
  };
}

/**
 * Returns a clean SVG data URL representing a default academic portrait avatar.
 */
export function createDefaultStudentPortraitDataUrl(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" width="360" height="440">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ECE7E2"/>
      <stop offset="100%" stop-color="#DDD4CC"/>
    </linearGradient>
    <linearGradient id="blazer" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#272024"/>
      <stop offset="100%" stop-color="#171315"/>
    </linearGradient>
  </defs>
  <rect width="360" height="440" fill="url(#bg)"/>
  <ellipse cx="114" cy="170" rx="10" ry="18" fill="#C98F6B"/>
  <ellipse cx="246" cy="170" rx="10" ry="18" fill="#C98F6B"/>
  <circle cx="180" cy="164" r="62" fill="#D59E7B"/>
  <path d="M116 156 C114 78, 246 78, 244 156 C234 126, 210 116, 180 116 C150 116, 126 126, 116 156 Z" fill="#1F191C"/>
  <rect x="155" y="212" width="50" height="48" rx="16" fill="#C98F6B"/>
  <path d="M48 440 C52 315, 112 268, 180 268 C248 268, 308 315, 312 440 Z" fill="url(#blazer)"/>
  <path d="M142 268 L180 340 L218 268 Z" fill="#F8F7F5"/>
  <path d="M172 282 L188 282 L184 352 L180 362 L176 352 Z" fill="#6F0D32"/>
  <path d="M138 268 L156 332 L180 340 L146 276 Z" fill="#322A2E"/>
  <path d="M222 268 L204 332 L180 340 L214 276 Z" fill="#322A2E"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Clean fallback SVG crest when no university logo image is uploaded.
 */
export function createGenericCrestDataUrl(shortName: string, accentColor: string): string {
  const letters = (shortName || 'UNIV').trim().slice(0, 4).toUpperCase();
  const safeColor = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#6F0D32';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <circle cx="60" cy="60" r="54" fill="none" stroke="${safeColor}" stroke-width="5"/>
  <circle cx="60" cy="60" r="46" fill="none" stroke="${safeColor}" stroke-width="1.5" stroke-dasharray="4 3"/>
  <path d="M36 40 H84 V64 C84 82 60 94 60 94 C60 94 36 82 36 64 Z" fill="${safeColor}" fill-opacity="0.1" stroke="${safeColor}" stroke-width="2.5"/>
  <text x="60" y="69" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="20" fill="${safeColor}">${letters}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createInitialStudentData(referenceDate: Date = new Date()): StudentCardData {
  const defaults = getCurrentTermDefaults(referenceDate);
  return {
    fullName: 'Mohammad Rumman',
    studentId: '24100421',
    program: 'B.Sc. in Computer Science & Engineering',
    school: 'School of Science & Engineering',
    academicTerm: defaults.academicTerm,
    academicYear: defaults.academicYear,
    issueDate: defaults.issueDate,
    expirationDate: defaults.expirationDate,
    bloodGroup: 'O+',
    dateOfBirth: '2004-05-14',
    emergencyPhone: '+880 1711-000421',
    photoDataUrl: createDefaultStudentPortraitDataUrl(),
    photoZoom: 1,
    photoOffsetY: 0,
    isSamplePhoto: true,
    university: {
      name: 'East Delta University',
      shortName: 'EDU',
      logoDataUrl: DEFAULT_EDU_LOGO_URL,
      address: 'Abdullah Al Noman Road, East Nasirabad, Chattogram 4209',
      phone: '+880 31-2589171',
      email: 'registrar@eastdelta.edu.bd',
      website: 'www.eastdelta.edu.bd',
    },
    design: {
      orientation: 'landscape',
      template: 'classic',
      accentColor: '#6F0D32',
      showQrCode: true,
      showBarcode: true,
    },
  };
}
