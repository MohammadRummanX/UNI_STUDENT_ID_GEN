import React, { useMemo, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { EnrollmentProofPanel } from './components/EnrollmentProofPanel';
import { StudentForm } from './components/StudentForm';
import { StudentIdCardPreview } from './components/StudentIdCardPreview';
import type { CardPreviewMode, PdfLayoutMode, StudentCardData } from './types/studentId';
import { buildPdfFilename, generateStudentIdPdfBlob } from './utils/cardPdfRenderer';
import { createInitialStudentData, validateStudentCard } from './utils/enrollment';

export default function App() {
  const [studentData, setStudentData] = useState<StudentCardData>(() =>
    createInitialStudentData(new Date())
  );
  const [previewMode, setPreviewMode] = useState<CardPreviewMode>('both');
  const [pdfLayout, setPdfLayout] = useState<PdfLayoutMode>('a4-sheet');
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const validation = useMemo(() => validateStudentCard(studentData, new Date()), [studentData]);

  const handleResetSample = () => {
    setStudentData(createInitialStudentData(new Date()));
    setExportMessage(null);
    setExportError(null);
  };

  const handleDownloadPdf = async () => {
    if (!validation.isCardReady) {
      if (validation.missingFields.length > 0) {
        setExportError(
          `Please provide required details before downloading: ${validation.missingFields.join(', ')}.`
        );
      } else {
        setExportError(
          'Include at least one active proof of current enrollment (current term/year, issue date within 90 days, or unexpired expiration date).'
        );
      }
      setExportMessage(null);
      return;
    }

    setIsExporting(true);
    setExportError(null);
    setExportMessage(null);

    try {
      const blob = await generateStudentIdPdfBlob(studentData, pdfLayout);
      const url = URL.createObjectURL(blob);
      const filename = buildPdfFilename(studentData);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      setExportMessage(`Downloaded ${filename} (Front and Back sides).`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate PDF.';
      setExportError(message);
    } finally {
      setIsExporting(false);
    }
  };

  const accent = studentData.design.accentColor || '#6F0D32';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F4F1] text-stone-900">
      {/* Three-Zone Top Bar */}
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
          <a
            href="#top"
            className="font-[Plus_Jakarta_Sans] text-base sm:text-lg font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
          >
            Student ID Studio
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
          >
            <a
              href="#student-editor"
              className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Customize
            </a>
            <a
              href="#card-preview"
              className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Card Preview
            </a>
            <a
              href="#enrollment-proof"
              className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Enrollment Proof
            </a>
          </nav>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 text-xs font-semibold text-white rounded-lg transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
            style={{ backgroundColor: accent }}
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="sm:hidden">Download PDF</span>
            <span className="hidden sm:inline">Download PDF (Both Sides)</span>
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 text-balance">
              Custom University Student ID Generator
            </h1>
            <p className="text-sm sm:text-base text-stone-600 mt-1">
              Customize your university branding, profile, card layout, and download both sides as
              a clean PDF.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-stone-500 tabular-nums whitespace-nowrap">
            <span>{studentData.design.orientation === 'portrait' ? 'Portrait' : 'Landscape'}</span>
            <span aria-hidden="true">·</span>
            <span>
              {studentData.design.orientation === 'portrait'
                ? '53.98 × 85.6 mm'
                : '85.6 × 53.98 mm'}
            </span>
          </div>
        </div>

        {exportError && (
          <div
            role="alert"
            className="px-4 py-3 text-sm font-medium text-red-900 bg-red-50 border border-red-200 rounded-xl"
          >
            {exportError}
          </div>
        )}

        {exportMessage && (
          <div
            role="status"
            className="px-4 py-3 text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl"
          >
            {exportMessage}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-8 items-start">
          {/* Left: Minimal 3-Tab Customizer */}
          <div id="student-editor" className="min-w-0">
            <StudentForm
              data={studentData}
              onChange={setStudentData}
              onResetSample={handleResetSample}
            />
          </div>

          {/* Right: Live Dual-Sided Card Preview + Enrollment Verification */}
          <div id="card-preview" className="space-y-6 min-w-0">
            <section
              aria-label="Live ID card preview and PDF controls"
              className="bg-white border border-stone-200 rounded-xl p-4 sm:p-6 space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
                <div
                  role="group"
                  aria-label="Card side view"
                  className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-lg"
                >
                  {(
                    [
                      { id: 'both', label: 'Both Sides' },
                      { id: 'front', label: 'Front' },
                      { id: 'back', label: 'Back' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewMode(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        previewMode === tab.id
                          ? 'bg-white text-stone-900 shadow-sm'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <label htmlFor="pdf-layout" className="sr-only">
                    PDF layout format
                  </label>
                  <select
                    id="pdf-layout"
                    value={pdfLayout}
                    onChange={(e) => setPdfLayout(e.target.value as PdfLayoutMode)}
                    className="flex-1 sm:flex-initial min-w-0 px-3 py-2 text-xs font-medium text-stone-700 bg-stone-50 border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                  >
                    <option value="a4-sheet">A4 Scan Sheet (Cards Only)</option>
                    <option value="two-page-card">2-Page CR-80 Card (Front / Back)</option>
                  </select>

                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    disabled={isExporting}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    {isExporting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    Download PDF
                  </button>
                </div>
              </div>

              <div className="bg-[#EFECE7] border border-stone-200 rounded-xl p-4 sm:p-8">
                <StudentIdCardPreview data={studentData} viewMode={previewMode} />
              </div>
            </section>

            <EnrollmentProofPanel validation={validation} />
          </div>
        </div>
      </main>

      <footer className="border-t border-stone-200 bg-white mt-8">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500">
          <span>
            {studentData.university.name || 'University Student ID Studio'}
            {studentData.university.address ? ` · ${studentData.university.address}` : ''}
          </span>
          <span className="tabular-nums">CR-80 Dual-Sided PDF Export</span>
        </div>
      </footer>
    </div>
  );
}
