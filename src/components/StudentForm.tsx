import React, { useRef, useState } from 'react';
import { CalendarCheck2, ImagePlus, RotateCcw, Trash2, Upload } from 'lucide-react';
import {
  ACCENT_PRESETS,
  BLOOD_GROUPS,
  CARD_TEMPLATES,
  DEFAULT_EDU_LOGO_URL,
  type BloodGroup,
  type CardDesignOptions,
  type CardOrientation,
  type StudentCardData,
  type UniversityProfile,
} from '../types/studentId';
import {
  createDefaultStudentPortraitDataUrl,
  getCurrentTermDefaults,
} from '../utils/enrollment';

type EditorTab = 'profile' | 'university' | 'design';

interface StudentFormProps {
  data: StudentCardData;
  onChange: (updater: (prev: StudentCardData) => StudentCardData) => void;
  onResetSample: () => void;
}

export const StudentForm: React.FC<StudentFormProps> = ({
  data,
  onChange,
  onResetSample,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const studentFileRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  const updateField = <K extends keyof StudentCardData>(key: K, value: StudentCardData[K]) => {
    onChange((prev) => ({ ...prev, [key]: value }));
  };

  const updateUniversity = <K extends keyof UniversityProfile>(
    key: K,
    value: UniversityProfile[K]
  ) => {
    onChange((prev) => ({
      ...prev,
      university: { ...prev.university, [key]: value },
    }));
  };

  const updateDesign = <K extends keyof CardDesignOptions>(
    key: K,
    value: CardDesignOptions[K]
  ) => {
    onChange((prev) => ({
      ...prev,
      design: { ...prev.design, [key]: value },
    }));
  };

  const readImageFile = (file: File | undefined, onSuccess: (url: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a PNG, JPG, WEBP, or SVG image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image file must be under 10 MB.');
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSuccess(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAutoSetValidDates = () => {
    const defaults = getCurrentTermDefaults(new Date());
    onChange((prev) => ({
      ...prev,
      academicTerm: defaults.academicTerm,
      academicYear: defaults.academicYear,
      issueDate: defaults.issueDate,
      expirationDate: defaults.expirationDate,
    }));
  };

  const accent = data.design.accentColor || '#6F0D32';

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5"
      aria-label="ID card customization form"
    >
      {/* Header & 3-Tab Segmented Switch */}
      <div className="space-y-4 pb-4 border-b border-stone-200">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-stone-900">Customize Card</h2>
          <button
            type="button"
            onClick={onResetSample}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Editor sections"
          className="grid grid-cols-3 gap-1 p-1 bg-stone-100 rounded-lg"
        >
          {(
            [
              { id: 'profile', label: 'My Profile' },
              { id: 'university', label: 'University' },
              { id: 'design', label: 'Design' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {uploadError && (
        <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 px-3 py-2 rounded-lg">
          {uploadError}
        </p>
      )}

      {/* TAB 1: STUDENT PROFILE & ENROLLMENT */}
      {activeTab === 'profile' && (
        <div className="space-y-5">
          {/* Portrait Upload */}
          <div className="space-y-3">
            <span className="block text-xs font-semibold text-stone-700">Student Photo</span>
            <div className="flex items-center gap-4 p-3.5 rounded-xl border border-dashed border-stone-300 bg-stone-50/70">
              <div className="w-14 h-[70px] rounded-lg overflow-hidden border border-stone-300 bg-stone-200 shrink-0 flex items-center justify-center">
                {data.photoDataUrl ? (
                  <img
                    src={data.photoDataUrl}
                    alt="Student portrait thumbnail"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImagePlus className="w-4 h-4 text-stone-400" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={studentFileRef}
                    id="student-photo-input"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) =>
                      readImageFile(e.target.files?.[0], (url) =>
                        onChange((prev) => ({
                          ...prev,
                          photoDataUrl: url,
                          photoZoom: 1,
                          photoOffsetY: 0,
                          isSamplePhoto: false,
                        }))
                      )
                    }
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => studentFileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    Upload Photo
                  </button>
                  {!data.photoDataUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          photoDataUrl: createDefaultStudentPortraitDataUrl(),
                          photoZoom: 1,
                          photoOffsetY: 0,
                          isSamplePhoto: true,
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-100 whitespace-nowrap"
                    >
                      Use Sample
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          photoDataUrl: '',
                          isSamplePhoto: false,
                        }))
                      }
                      aria-label="Remove student photo"
                      className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-stone-600 hover:text-red-700 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-stone-500">
                  {data.isSamplePhoto ? 'Sample portrait active.' : 'Portrait ready.'}
                </p>
              </div>
            </div>

            {data.photoDataUrl && (
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="flex justify-between text-[11px] text-stone-600">
                    <span>Zoom</span>
                    <span className="font-mono tabular-nums">{data.photoZoom.toFixed(1)}×</span>
                  </span>
                  <input
                    type="range"
                    min="1"
                    max="1.8"
                    step="0.05"
                    value={data.photoZoom}
                    onChange={(e) => updateField('photoZoom', Number(e.target.value))}
                    className="w-full accent-stone-800"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="flex justify-between text-[11px] text-stone-600">
                    <span>Vertical Crop</span>
                    <span className="font-mono tabular-nums">{data.photoOffsetY}%</span>
                  </span>
                  <input
                    type="range"
                    min="-25"
                    max="25"
                    step="1"
                    value={data.photoOffsetY}
                    onChange={(e) => updateField('photoOffsetY', Number(e.target.value))}
                    className="w-full accent-stone-800"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Core Identity */}
          <div className="pt-4 border-t border-stone-200 space-y-3.5">
            <div>
              <label htmlFor="full-name" className="block text-xs font-medium text-stone-700 mb-1">
                Full Name *
              </label>
              <input
                id="full-name"
                type="text"
                value={data.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="e.g. Mohammad Rumman"
                className="w-full px-3 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div className="grid grid-cols-[1.5fr_1fr] gap-3">
              <div>
                <label htmlFor="student-id" className="block text-xs font-medium text-stone-700 mb-1">
                  Student ID *
                </label>
                <input
                  id="student-id"
                  type="text"
                  value={data.studentId}
                  onChange={(e) => updateField('studentId', e.target.value)}
                  placeholder="24100421"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>

              <div>
                <label
                  htmlFor="blood-group"
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  Blood Group
                </label>
                <select
                  id="blood-group"
                  value={data.bloodGroup}
                  onChange={(e) => updateField('bloodGroup', e.target.value as BloodGroup)}
                  className="w-full px-3 py-2 text-sm font-mono text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg || 'none'} value={bg}>
                      {bg || 'Hide'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="program" className="block text-xs font-medium text-stone-700 mb-1">
                Program / Department *
              </label>
              <input
                id="program"
                type="text"
                value={data.program}
                onChange={(e) => updateField('program', e.target.value)}
                placeholder="B.Sc. in Computer Science"
                className="w-full px-3 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div>
              <label htmlFor="school" className="block text-xs font-medium text-stone-700 mb-1">
                Faculty / School
              </label>
              <input
                id="school"
                type="text"
                value={data.school}
                onChange={(e) => updateField('school', e.target.value)}
                placeholder="School of Science & Engineering"
                className="w-full px-3 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>
          </div>

          {/* Enrollment Dates */}
          <div className="pt-4 border-t border-stone-200 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-900">Enrollment Dates</span>
              <button
                type="button"
                onClick={handleAutoSetValidDates}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors"
              >
                <CalendarCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                Set Valid Dates
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="academic-term"
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  Current Term
                </label>
                <input
                  id="academic-term"
                  type="text"
                  value={data.academicTerm}
                  onChange={(e) => updateField('academicTerm', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label
                  htmlFor="academic-year"
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  Academic Year
                </label>
                <input
                  id="academic-year"
                  type="text"
                  value={data.academicYear}
                  onChange={(e) => updateField('academicYear', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label htmlFor="issue-date" className="block text-xs font-medium text-stone-700 mb-1">
                  Issue Date
                </label>
                <input
                  id="issue-date"
                  type="date"
                  value={data.issueDate}
                  onChange={(e) => updateField('issueDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label
                  htmlFor="expiration-date"
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  Expiration Date
                </label>
                <input
                  id="expiration-date"
                  type="date"
                  value={data.expirationDate}
                  onChange={(e) => updateField('expirationDate', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label htmlFor="dob" className="block text-xs font-medium text-stone-700 mb-1">
                  Date of Birth
                </label>
                <input
                  id="dob"
                  type="date"
                  value={data.dateOfBirth}
                  onChange={(e) => updateField('dateOfBirth', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
              <div>
                <label
                  htmlFor="emergency-phone"
                  className="block text-xs font-medium text-stone-700 mb-1"
                >
                  Emergency Phone
                </label>
                <input
                  id="emergency-phone"
                  type="text"
                  value={data.emergencyPhone}
                  onChange={(e) => updateField('emergencyPhone', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOM UNIVERSITY PROFILE */}
      {activeTab === 'university' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-stone-700">University Logo</span>
            <div className="flex items-center gap-4 p-3.5 rounded-xl border border-dashed border-stone-300 bg-stone-50/70">
              <div className="w-14 h-14 rounded-lg border border-stone-200 bg-white p-1.5 shrink-0 flex items-center justify-center">
                {data.university.logoDataUrl ? (
                  <img
                    src={data.university.logoDataUrl}
                    alt="University logo preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-[11px] font-bold text-stone-400">
                    {data.university.shortName || 'CREST'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={logoFileRef}
                  id="university-logo-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) =>
                    readImageFile(e.target.files?.[0], (url) => updateUniversity('logoDataUrl', url))
                  }
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => logoFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap"
                  style={{ backgroundColor: accent }}
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Upload Logo
                </button>
                {data.university.logoDataUrl ? (
                  <button
                    type="button"
                    onClick={() => updateUniversity('logoDataUrl', '')}
                    className="px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-red-700 rounded-lg"
                  >
                    Use Auto Crest
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => updateUniversity('logoDataUrl', DEFAULT_EDU_LOGO_URL)}
                    className="px-2.5 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg"
                  >
                    Restore Sample
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[1.7fr_1fr] gap-3">
            <div>
              <label htmlFor="uni-name" className="block text-xs font-medium text-stone-700 mb-1">
                University Name *
              </label>
              <input
                id="uni-name"
                type="text"
                value={data.university.name}
                onChange={(e) => updateUniversity('name', e.target.value)}
                placeholder="e.g. North South University"
                className="w-full px-3 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div>
              <label htmlFor="uni-short" className="block text-xs font-medium text-stone-700 mb-1">
                Abbreviation
              </label>
              <input
                id="uni-short"
                type="text"
                value={data.university.shortName}
                onChange={(e) => updateUniversity('shortName', e.target.value)}
                placeholder="NSU"
                className="w-full px-3 py-2 text-sm font-mono text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="uni-address" className="block text-xs font-medium text-stone-700 mb-1">
              Campus Address
            </label>
            <textarea
              id="uni-address"
              rows={2}
              value={data.university.address}
              onChange={(e) => updateUniversity('address', e.target.value)}
              placeholder="Street address, city, postal code, country"
              className="w-full px-3 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="uni-phone" className="block text-xs font-medium text-stone-700 mb-1">
                Phone Number
              </label>
              <input
                id="uni-phone"
                type="text"
                value={data.university.phone}
                onChange={(e) => updateUniversity('phone', e.target.value)}
                placeholder="+880 31-2589171"
                className="w-full px-3 py-2 text-sm font-mono text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>

            <div>
              <label htmlFor="uni-email" className="block text-xs font-medium text-stone-700 mb-1">
                Email Address
              </label>
              <input
                id="uni-email"
                type="email"
                value={data.university.email}
                onChange={(e) => updateUniversity('email', e.target.value)}
                placeholder="registrar@university.edu"
                className="w-full px-3 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="uni-website" className="block text-xs font-medium text-stone-700 mb-1">
              University Website
            </label>
            <input
              id="uni-website"
              type="text"
              value={data.university.website}
              onChange={(e) => updateUniversity('website', e.target.value)}
              placeholder="www.university.edu"
              className="w-full px-3 py-2 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:outline-none focus:border-stone-900"
            />
          </div>
        </div>
      )}

      {/* TAB 3: DESIGN & ORIENTATION */}
      {activeTab === 'design' && (
        <div className="space-y-5">
          {/* Orientation */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-stone-700">Card Orientation</span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'landscape', label: 'Landscape', sub: '85.6 × 53.98 mm' },
                  { id: 'portrait', label: 'Portrait', sub: '53.98 × 85.6 mm' },
                ] as const
              ).map((opt) => {
                const selected = data.design.orientation === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateDesign('orientation', opt.id as CardOrientation)}
                    className={`p-3 text-left rounded-xl border transition-colors ${
                      selected
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-white text-stone-800 hover:border-stone-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                        selected ? 'text-stone-300' : 'text-stone-500'
                      }`}
                    >
                      {opt.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Card Design Templates */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-stone-700">Card Style</span>
            <div className="space-y-2">
              {CARD_TEMPLATES.map((tpl) => {
                const selected = data.design.template === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => updateDesign('template', tpl.id)}
                    className={`w-full p-3 text-left rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                      selected
                        ? 'border-stone-900 bg-stone-50'
                        : 'border-stone-200 bg-white hover:border-stone-300'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-stone-900">{tpl.name}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5">{tpl.summary}</div>
                    </div>
                    <span
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
                        selected ? 'border-[4px] border-stone-900 bg-white' : 'border-stone-300'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-stone-700">Brand Accent Color</span>
            <div className="flex items-center gap-2.5">
              {ACCENT_PRESETS.map((preset) => {
                const active = accent.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    aria-label={`Select ${preset.label} accent color`}
                    onClick={() => updateDesign('accentColor', preset.hex)}
                    className={`w-8 h-8 rounded-lg border transition-transform ${
                      active ? 'ring-2 ring-offset-2 ring-stone-900 scale-105' : 'border-stone-300'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
              <label className="ml-auto inline-flex items-center gap-1.5 text-xs text-stone-600">
                <span>Custom</span>
                <input
                  type="color"
                  aria-label="Custom brand accent color"
                  value={accent}
                  onChange={(e) => updateDesign('accentColor', e.target.value)}
                  className="w-8 h-8 rounded border border-stone-300 bg-white cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Scannable Code Toggles */}
          <div className="pt-3 border-t border-stone-200 space-y-2.5">
            <span className="block text-xs font-semibold text-stone-700">Back-of-Card Codes</span>

            <label className="flex items-center justify-between gap-3 py-1.5 cursor-pointer">
              <div>
                <div className="text-xs font-medium text-stone-900">Include QR Code</div>
                <div className="text-[11px] text-stone-500">
                  Scannable QR encoding your Student ID
                </div>
              </div>
              <input
                type="checkbox"
                checked={data.design.showQrCode}
                onChange={(e) => updateDesign('showQrCode', e.target.checked)}
                className="w-4 h-4 accent-stone-900 rounded"
              />
            </label>

            <label className="flex items-center justify-between gap-3 py-1.5 cursor-pointer">
              <div>
                <div className="text-xs font-medium text-stone-900">Include Barcode</div>
                <div className="text-[11px] text-stone-500">
                  Code-128B barcode encoding your Student ID
                </div>
              </div>
              <input
                type="checkbox"
                checked={data.design.showBarcode}
                onChange={(e) => updateDesign('showBarcode', e.target.checked)}
                className="w-4 h-4 accent-stone-900 rounded"
              />
            </label>
          </div>
        </div>
      )}
    </form>
  );
};
