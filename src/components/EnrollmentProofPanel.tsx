import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import type { EnrollmentValidationResult } from '../types/studentId';

interface EnrollmentProofPanelProps {
  validation: EnrollmentValidationResult;
}

export const EnrollmentProofPanel: React.FC<EnrollmentProofPanelProps> = ({ validation }) => {
  const criteria = [
    validation.academicTermCheck,
    validation.issueDateCheck,
    validation.expirationDateCheck,
  ];

  return (
    <section
      id="enrollment-proof"
      aria-label="Proof of current enrollment checklist"
      className="bg-white border border-stone-200 rounded-xl p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h2 className="text-base font-bold text-stone-900">
            Proof of Current Enrollment Verification
          </h2>
          <p className="text-sm text-stone-500 mt-0.5">
            Card qualifies when university name, student photo, full name, and at least one
            current enrollment marker are valid.
          </p>
        </div>

        <div
          data-testid="enrollment-overall-status"
          className={`inline-flex items-center gap-2 text-xs font-semibold ${
            validation.isCardReady
              ? 'text-emerald-800'
              : validation.isProofValid
                ? 'text-amber-800'
                : 'text-red-800'
          }`}
        >
          {validation.isCardReady ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>Verified &amp; Ready for PDF</span>
            </>
          ) : validation.isProofValid ? (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>Missing: {validation.missingFields.join(', ')}</span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
              <span>No active enrollment date</span>
            </>
          )}
        </div>
      </div>

      <div className="divide-y divide-stone-100">
        {criteria.map((item) => (
          <div key={item.label} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
            {item.valid ? (
              <CheckCircle2
                className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="w-4 h-4 text-amber-600 mt-0.5 shrink-0"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <span className="text-sm font-medium text-stone-900">{item.label}</span>
              <span
                className={`text-xs tabular-nums ${
                  item.valid ? 'text-stone-600' : 'text-amber-800 font-medium'
                }`}
              >
                {item.detail}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
