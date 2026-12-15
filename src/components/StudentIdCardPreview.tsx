import React, { useMemo } from 'react';
import type { CardPreviewMode, StudentCardData } from '../types/studentId';
import { encodeCode128B, generateQrMatrix } from '../utils/codes';
import { createGenericCrestDataUrl, formatCardDate } from '../utils/enrollment';

interface StudentIdCardPreviewProps {
  data: StudentCardData;
  viewMode: CardPreviewMode;
}

function QrBlock({
  studentId,
  sizeClass,
}: {
  studentId: string;
  sizeClass: string;
}) {
  const qrMatrix = useMemo(() => generateQrMatrix(studentId || '24100421'), [studentId]);
  const qrQuiet = 2;
  const qrViewSize = qrMatrix.length + qrQuiet * 2;

  return (
    <div className="bg-white border border-[#DDD6D0] rounded-[1.1cqw] p-[1cqw] flex flex-col items-center">
      <svg
        viewBox={`0 0 ${qrViewSize} ${qrViewSize}`}
        className={sizeClass}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR code for Student ID ${studentId || '24100421'}`}
      >
        <rect x={0} y={0} width={qrViewSize} height={qrViewSize} fill="#FFFFFF" />
        {qrMatrix.map((row, rIdx) =>
          row.map((filled, cIdx) =>
            filled ? (
              <rect
                key={`${rIdx}-${cIdx}`}
                x={cIdx + qrQuiet}
                y={rIdx + qrQuiet}
                width={1}
                height={1}
                fill="#000000"
              />
            ) : null
          )
        )}
      </svg>
      <div className="font-mono text-[1.15cqw] font-semibold tracking-wider text-[#5D5356] mt-[0.45cqw]">
        STUDENT ID QR
      </div>
    </div>
  );
}

function BarcodeBlock({ studentId, isPortrait }: { studentId: string; isPortrait: boolean }) {
  const barcode = useMemo(() => encodeCode128B(studentId || '24100421', 10), [studentId]);

  return (
    <div className="flex flex-col items-center w-full">
      <svg
        viewBox={`0 0 ${barcode.totalModules} 24`}
        preserveAspectRatio="none"
        className={`${isPortrait ? 'w-[78%] h-[8cqw]' : 'w-[58%] h-[5.6cqw]'} bg-white`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`Code 128 barcode for Student ID ${barcode.text}`}
      >
        <rect x={0} y={0} width={barcode.totalModules} height={24} fill="#FFFFFF" />
        {barcode.bars.map((bar, idx) => (
          <rect key={idx} x={bar.x} y={0} width={bar.width} height={24} fill="#000000" />
        ))}
      </svg>
      <div
        className={`font-mono font-semibold tracking-[0.2em] text-[#181315] mt-[0.4cqw] tabular-nums ${
          isPortrait ? 'text-[2.2cqw]' : 'text-[1.5cqw]'
        }`}
      >
        {barcode.text}
      </div>
    </div>
  );
}

function FrontCard({ data }: { data: StudentCardData }) {
  const { university, design } = data;
  const isPortrait = design.orientation === 'portrait';
  const accent = design.accentColor || '#6F0D32';
  const logoSrc = useMemo(
    () => university.logoDataUrl || createGenericCrestDataUrl(university.shortName, accent),
    [university.logoDataUrl, university.shortName, accent]
  );

  const uniName = (university.name || 'University Name').toUpperCase();
  const uniSub = `${university.shortName ? `${university.shortName.toUpperCase()} · ` : ''}OFFICIAL STUDENT ID`;

  if (isPortrait) {
    return (
      <div
        data-testid="id-card-front"
        className="relative w-full aspect-[53.98/85.6] bg-white rounded-[12px] overflow-hidden border border-[#D8D0C8] shadow-[0_14px_34px_-16px_rgba(24,19,21,0.22)] select-none flex flex-col justify-between"
        style={{ containerType: 'inline-size' }}
      >
        {design.template === 'minimal' && (
          <div
            className="absolute left-0 top-0 bottom-0 w-[3.2%]"
            style={{ backgroundColor: accent }}
          />
        )}

        {/* Watermark */}
        <img
          src={logoSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[44%] w-[52%] aspect-square object-contain opacity-[0.04]"
        />

        <div className="relative z-10 flex flex-col justify-between h-full">
          {/* Top Bar */}
          {design.template === 'classic' && (
            <div className="w-full h-[1.5%]" style={{ backgroundColor: accent }} />
          )}

          {/* Header */}
          <div
            className={`px-[6%] py-[4.5%] flex items-center gap-[3cqw] ${
              design.template === 'modern'
                ? 'text-white'
                : design.template === 'minimal'
                  ? 'pl-[8%] border-b border-[#E5DFD9]'
                  : 'border-b-[2px] border-[#B5945B]/75 mx-[5%] px-0'
            }`}
            style={design.template === 'modern' ? { backgroundColor: accent } : undefined}
          >
            <div
              className={`w-[13cqw] h-[13cqw] shrink-0 flex items-center justify-center overflow-hidden ${
                design.template === 'modern' ? 'bg-white rounded-[1.8cqw] p-[1cqw]' : ''
              }`}
            >
              <img
                src={logoSrc}
                alt={`${university.name || 'University'} logo`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="font-[Plus_Jakarta_Sans] font-extrabold text-[4cqw] leading-[1.12] tracking-tight break-words line-clamp-2"
                style={design.template === 'modern' ? undefined : { color: accent }}
              >
                {uniName}
              </div>
              <div
                className={`text-[2.15cqw] font-semibold tracking-[0.06em] mt-[0.7cqw] truncate ${
                  design.template === 'modern' ? 'text-white/85' : 'text-[#5D5356]'
                }`}
              >
                {uniSub}
              </div>
            </div>
          </div>

          {/* Center Photo & Identity */}
          <div
            className={`flex-1 flex flex-col items-center justify-between py-[4.5%] ${
              design.template === 'minimal' ? 'pl-[8.5%] pr-[6%]' : 'px-[6%]'
            }`}
          >
            <div className="w-full flex flex-col items-center text-center">
              <div className="w-[46%] aspect-[3/3.55] rounded-[2cqw] overflow-hidden border-[1.5px] border-[#CFC6BE] bg-[#F2EFEA]">
                {data.photoDataUrl ? (
                  <img
                    src={data.photoDataUrl}
                    alt={`Portrait of ${data.fullName || 'student'}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    style={{
                      transform: `scale(${data.photoZoom || 1}) translateY(${data.photoOffsetY || 0}%)`,
                      transformOrigin: 'center center',
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[2.4cqw] text-[#7A6F72]">
                    No Photo
                  </div>
                )}
              </div>

              <div className="mt-[3cqw] w-full">
                <div className="font-[Plus_Jakarta_Sans] font-extrabold text-[5cqw] leading-[1.14] text-[#181315] line-clamp-2 break-words">
                  {data.fullName || 'Student Full Name'}
                </div>
                <div className="font-[Plus_Jakarta_Sans] font-semibold text-[3cqw] leading-[1.22] text-[#2A2225] mt-[1cqw] line-clamp-2">
                  {data.program || 'Degree Program'}
                </div>
                {data.school && (
                  <div className="text-[2.25cqw] text-[#5D5356] mt-[0.6cqw] truncate">
                    {data.school}
                  </div>
                )}
              </div>
            </div>

            {/* Metadata Box */}
            <div className="w-full border-t border-[#DDD6D0] pt-[2.8cqw] grid grid-cols-2 gap-x-[3cqw] gap-y-[2cqw]">
              <div>
                <div className="text-[1.95cqw] font-semibold tracking-wider text-[#5D5356]">
                  STUDENT ID
                </div>
                <div className="font-mono font-bold text-[3cqw] text-[#181315] tabular-nums truncate">
                  {data.studentId || '—'}
                </div>
              </div>
              <div>
                <div className="text-[1.95cqw] font-semibold tracking-wider text-[#5D5356]">
                  {data.bloodGroup ? 'BLOOD / TERM' : 'ACTIVE TERM'}
                </div>
                <div
                  className="font-mono font-bold text-[2.7cqw] tabular-nums truncate"
                  style={{ color: accent }}
                >
                  {data.bloodGroup ? `${data.bloodGroup} · ` : ''}
                  {data.academicTerm || '—'}
                </div>
              </div>
              <div>
                <div className="text-[1.95cqw] font-semibold tracking-wider text-[#5D5356]">
                  ISSUE DATE
                </div>
                <div className="font-mono font-semibold text-[2.6cqw] text-[#181315] tabular-nums">
                  {formatCardDate(data.issueDate)}
                </div>
              </div>
              <div>
                <div className="text-[1.95cqw] font-semibold tracking-wider text-[#5D5356]">
                  EXPIRATION
                </div>
                <div
                  className="font-mono font-bold text-[2.6cqw] tabular-nums"
                  style={{ color: accent }}
                >
                  {formatCardDate(data.expirationDate)}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Footer */}
          <div
            className={`px-[6%] py-[2.4%] flex items-center justify-between text-[2.1cqw] ${
              design.template === 'minimal'
                ? 'pl-[8.5%] bg-[#F7F4F1] text-[#3B3235] border-t border-[#DDD6D0]'
                : 'text-white'
            }`}
            style={design.template === 'minimal' ? undefined : { backgroundColor: accent }}
          >
            <span className="font-medium truncate">{university.website || university.email || 'Official Student ID'}</span>
            <span className="font-semibold tracking-wide shrink-0 ml-[2cqw]">
              {data.academicYear || 'ACTIVE'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // LANDSCAPE FRONT CARD
  return (
    <div
      data-testid="id-card-front"
      className="relative w-full aspect-[85.6/53.98] bg-white rounded-[12px] overflow-hidden border border-[#D8D0C8] shadow-[0_14px_34px_-16px_rgba(24,19,21,0.22)] select-none"
      style={{ containerType: 'inline-size' }}
    >
      {design.template === 'classic' && (
        <div className="w-full h-[2.1%]" style={{ backgroundColor: accent }} />
      )}
      {design.template === 'minimal' && (
        <div
          className="absolute left-0 top-0 bottom-0 w-[2.1%]"
          style={{ backgroundColor: accent }}
        />
      )}

      {/* Subtle Logo Watermark */}
      <img
        src={logoSrc}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute right-[5%] top-[24%] w-[33.5%] aspect-square object-contain opacity-[0.045]"
      />

      <div
        className={`relative z-10 flex flex-col justify-between ${
          design.template === 'classic' ? 'h-[97.9%]' : 'h-full'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-[2cqw] ${
            design.template === 'modern'
              ? 'px-[4.1%] py-[2.4%] text-white'
              : design.template === 'minimal'
                ? 'pl-[5.5%] pr-[4.1%] pt-[2.8%] pb-[2%] border-b border-[#E5DFD9]'
                : 'pt-[2.2%] pb-[1.8%] border-b-[2px] border-[#B5945B]/75 mx-[4%]'
          }`}
          style={design.template === 'modern' ? { backgroundColor: accent } : undefined}
        >
          <div className="flex items-center gap-[2.2cqw] min-w-0">
            <div
              className={`w-[8.6cqw] h-[8.6cqw] shrink-0 flex items-center justify-center overflow-hidden ${
                design.template === 'modern' ? 'bg-white rounded-[1.1cqw] p-[0.7cqw]' : ''
              }`}
            >
              <img
                src={logoSrc}
                alt={`${university.name || 'University'} logo`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div
                className="font-[Plus_Jakarta_Sans] font-extrabold text-[2.7cqw] leading-[1.1] tracking-tight truncate"
                style={design.template === 'modern' ? undefined : { color: accent }}
              >
                {uniName}
              </div>
              <div
                className={`text-[1.48cqw] font-semibold tracking-[0.06em] mt-[0.35cqw] truncate ${
                  design.template === 'modern' ? 'text-white/85' : 'text-[#5D5356]'
                }`}
              >
                {uniSub}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className={`text-[1.3cqw] font-semibold tracking-[0.08em] ${
                design.template === 'modern' ? 'text-white/80' : 'text-[#5D5356]'
              }`}
            >
              ACTIVE TERM
            </div>
            <div
              className="font-mono font-bold text-[2cqw] tabular-nums leading-tight"
              style={design.template === 'modern' ? undefined : { color: accent }}
            >
              {(data.academicTerm || 'Fall 2026').toUpperCase()}
            </div>
          </div>
        </div>

        {/* Main Body */}
        <div
          className={`flex-1 py-[2.8%] grid grid-cols-[26%_1fr] gap-[3.5cqw] items-stretch ${
            design.template === 'minimal' ? 'pl-[5.5%] pr-[4.1%]' : 'px-[4.1%]'
          }`}
        >
          {/* Left Portrait + ID/Blood */}
          <div className="flex flex-col justify-between gap-[1.6cqw]">
            <div className="relative w-full aspect-[3/3.6] rounded-[1.1cqw] overflow-hidden border-[1.5px] border-[#CFC6BE] bg-[#F2EFEA]">
              {data.photoDataUrl ? (
                <img
                  src={data.photoDataUrl}
                  alt={`Portrait of ${data.fullName || 'student'}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  style={{
                    transform: `scale(${data.photoZoom || 1}) translateY(${data.photoOffsetY || 0}%)`,
                    transformOrigin: 'center center',
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[1.6cqw] text-[#7A6F72]">
                  No Photo
                </div>
              )}
            </div>

            <div
              className={`grid ${
                data.bloodGroup ? 'grid-cols-[1.6fr_1fr]' : 'grid-cols-1'
              } gap-[1cqw] bg-[#F7F4F1] border border-[#DDD6D0] rounded-[0.9cqw] px-[1.5cqw] py-[1.1cqw]`}
            >
              <div className="min-w-0">
                <div className="text-[1.2cqw] font-semibold tracking-wider text-[#5D5356]">
                  STUDENT ID
                </div>
                <div className="font-mono font-bold text-[1.95cqw] text-[#181315] tabular-nums truncate">
                  {data.studentId || '—'}
                </div>
              </div>
              {data.bloodGroup && (
                <div className="text-right">
                  <div className="text-[1.2cqw] font-semibold tracking-wider text-[#5D5356]">
                    BLOOD
                  </div>
                  <div className="font-mono font-extrabold text-[1.95cqw]" style={{ color: accent }}>
                    {data.bloodGroup}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Student Info & Dates */}
          <div className="flex flex-col justify-between min-w-0">
            <div>
              <div className="text-[1.35cqw] font-semibold tracking-[0.07em] text-[#5D5356]">
                STUDENT FULL NAME
              </div>
              <div className="font-[Plus_Jakarta_Sans] font-extrabold text-[3.3cqw] leading-[1.15] text-[#181315] mt-[0.4cqw] line-clamp-2 break-words">
                {data.fullName || 'Student Full Name'}
              </div>

              <div className="mt-[1.8cqw]">
                <div className="text-[1.35cqw] font-semibold tracking-[0.07em] text-[#5D5356]">
                  PROGRAM &amp; DEPARTMENT
                </div>
                <div className="font-[Plus_Jakarta_Sans] font-bold text-[2.05cqw] leading-[1.2] text-[#2A2225] mt-[0.3cqw] line-clamp-2">
                  {data.program || 'Degree Program'}
                </div>
                {data.school && (
                  <div className="text-[1.5cqw] text-[#5D5356] mt-[0.25cqw] truncate">
                    {data.school}
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-[#DDD6D0] pt-[1.5cqw] grid grid-cols-2 gap-x-[2.5cqw] gap-y-[1.2cqw]">
              <div>
                <div className="text-[1.25cqw] font-semibold tracking-[0.06em] text-[#5D5356]">
                  ACADEMIC YEAR
                </div>
                <div className="font-mono font-semibold text-[1.85cqw] text-[#181315] tabular-nums">
                  {data.academicYear || '—'}
                </div>
              </div>
              <div>
                <div className="text-[1.25cqw] font-semibold tracking-[0.06em] text-[#5D5356]">
                  TERM
                </div>
                <div className="font-mono font-semibold text-[1.85cqw] text-[#181315] tabular-nums truncate">
                  {data.academicTerm || '—'}
                </div>
              </div>
              <div>
                <div className="text-[1.25cqw] font-semibold tracking-[0.06em] text-[#5D5356]">
                  ISSUE DATE
                </div>
                <div className="font-mono font-semibold text-[1.85cqw] text-[#181315] tabular-nums">
                  {formatCardDate(data.issueDate)}
                </div>
              </div>
              <div>
                <div className="text-[1.25cqw] font-semibold tracking-[0.06em] text-[#5D5356]">
                  EXPIRATION DATE
                </div>
                <div
                  className="font-mono font-bold text-[1.85cqw] tabular-nums"
                  style={{ color: accent }}
                >
                  {formatCardDate(data.expirationDate)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div
          className={`py-[1.6%] flex items-center justify-between text-[1.5cqw] ${
            design.template === 'minimal'
              ? 'pl-[5.5%] pr-[4.1%] bg-[#F7F4F1] text-[#3B3235] border-t border-[#DDD6D0]'
              : 'px-[4.1%] text-white'
          }`}
          style={design.template === 'minimal' ? undefined : { backgroundColor: accent }}
        >
          <span className="font-medium tracking-wide truncate">
            {university.website || university.email || university.name}
          </span>
          <span className="font-semibold tracking-[0.04em] shrink-0 ml-[2cqw]">
            PROOF OF CURRENT ENROLLMENT
          </span>
        </div>
      </div>
    </div>
  );
}

function BackCard({ data }: { data: StudentCardData }) {
  const { university, design } = data;
  const isPortrait = design.orientation === 'portrait';
  const accent = design.accentColor || '#6F0D32';
  const logoSrc = useMemo(
    () => university.logoDataUrl || createGenericCrestDataUrl(university.shortName, accent),
    [university.logoDataUrl, university.shortName, accent]
  );
  const contactLine = [university.phone, university.email, university.website]
    .filter((v) => v && v.trim())
    .join(' · ');

  if (isPortrait) {
    return (
      <div
        data-testid="id-card-back"
        className="relative w-full aspect-[53.98/85.6] bg-white rounded-[12px] overflow-hidden border border-[#D8D0C8] shadow-[0_14px_34px_-16px_rgba(24,19,21,0.22)] select-none flex flex-col justify-between"
        style={{ containerType: 'inline-size' }}
      >
        {design.template === 'minimal' && (
          <div
            className="absolute left-0 top-0 bottom-0 w-[3.2%]"
            style={{ backgroundColor: accent }}
          />
        )}
        {design.template !== 'minimal' && (
          <div className="w-full h-[1.5%]" style={{ backgroundColor: accent }} />
        )}

        <div
          className={`flex-1 flex flex-col justify-between py-[4.5%] ${
            design.template === 'minimal' ? 'pl-[8.5%] pr-[6%]' : 'px-[6%]'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-[2.5cqw] pb-[3cqw] border-b border-[#DDD6D0]">
            <div className="flex items-center gap-[2.5cqw] min-w-0">
              <img
                src={logoSrc}
                alt={`${university.name || 'University'} logo`}
                referrerPolicy="no-referrer"
                className="w-[10cqw] h-[10cqw] object-contain shrink-0"
              />
              <div className="min-w-0">
                <div
                  className="font-[Plus_Jakarta_Sans] font-bold text-[3.1cqw] leading-tight truncate"
                  style={{ color: accent }}
                >
                  {university.name || 'University Name'}
                </div>
                <div className="font-mono text-[2.1cqw] text-[#5D5356] tabular-nums">
                  ID {data.studentId || '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Certification & Address */}
          <div className="space-y-[2.5cqw]">
            <p className="text-[2.25cqw] leading-[1.45] text-[#2A2225]">
              This card certifies that the holder is a currently enrolled student of{' '}
              <span className="font-semibold">{university.name || 'this institution'}</span> for the
              indicated term. If found, please return to the Student Services or Registrar office.
            </p>

            <div className="space-y-[0.7cqw]">
              <div className="text-[1.95cqw] font-bold tracking-[0.06em] text-[#5D5356]">
                CAMPUS ADDRESS &amp; CONTACT
              </div>
              {university.address && (
                <div className="text-[2.2cqw] font-medium text-[#181315] leading-snug">
                  {university.address}
                </div>
              )}
              {contactLine && (
                <div className="font-mono text-[2cqw] leading-snug break-all" style={{ color: accent }}>
                  {contactLine}
                </div>
              )}
            </div>

            <div className="bg-[#F7F4F1] border border-[#DDD6D0] rounded-[1.4cqw] p-[2.4cqw] space-y-[1.4cqw]">
              <div className="grid grid-cols-2 gap-[2cqw]">
                <div>
                  <div className="text-[1.8cqw] font-semibold text-[#5D5356]">TERM / YEAR</div>
                  <div className="font-mono font-bold text-[2.2cqw] text-[#181315] truncate">
                    {data.academicTerm || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[1.8cqw] font-semibold text-[#5D5356]">VALID THRU</div>
                  <div className="font-mono font-bold text-[2.2cqw]" style={{ color: accent }}>
                    {formatCardDate(data.expirationDate)}
                  </div>
                </div>
              </div>
              <div className="pt-[1.2cqw] border-t border-[#DDD6D0] text-[1.95cqw] text-[#5D5356] tabular-nums truncate">
                Issued: {formatCardDate(data.issueDate)} · Emergency: {data.emergencyPhone || '—'}
              </div>
            </div>
          </div>

          {/* QR / Signature / Barcode */}
          <div className="space-y-[2.5cqw] flex flex-col items-center">
            {design.showQrCode && (
              <QrBlock studentId={data.studentId} sizeClass="w-[24cqw] h-[24cqw]" />
            )}

            {design.showBarcode && (
              <div className="w-full pt-[1.5cqw] border-t border-[#DDD6D0]">
                <BarcodeBlock studentId={data.studentId} isPortrait />
              </div>
            )}

            <div className="w-[70%] text-center pt-[1cqw]">
              <div className="border-t border-[#9E9396] pt-[0.6cqw] text-[2cqw] font-semibold text-[#5D5356]">
                Authorized Registrar, {university.shortName || 'University'}
              </div>
            </div>
          </div>
        </div>

        {design.template !== 'minimal' && (
          <div className="w-full h-[1.5%]" style={{ backgroundColor: accent }} />
        )}
      </div>
    );
  }

  // LANDSCAPE BACK CARD
  return (
    <div
      data-testid="id-card-back"
      className="relative w-full aspect-[85.6/53.98] bg-white rounded-[12px] overflow-hidden border border-[#D8D0C8] shadow-[0_14px_34px_-16px_rgba(24,19,21,0.22)] select-none"
      style={{ containerType: 'inline-size' }}
    >
      {design.template === 'minimal' ? (
        <div
          className="absolute left-0 top-0 bottom-0 w-[2.1%]"
          style={{ backgroundColor: accent }}
        />
      ) : (
        <div className="w-full h-[2.1%]" style={{ backgroundColor: accent }} />
      )}

      {/* Subtle Logo Watermark */}
      <img
        src={logoSrc}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute left-[18%] top-[24%] w-[31%] aspect-square object-contain opacity-[0.04]"
      />

      <div
        className={`relative z-10 flex flex-col justify-between ${
          design.template === 'minimal' ? 'h-full pl-[2.1%]' : 'h-[95.8%]'
        }`}
      >
        {/* Header */}
        <div className="mx-[4%] pt-[2%] pb-[1.6%] flex items-center justify-between border-b-[2px] border-[#B5945B]/75">
          <div className="flex items-center gap-[1.8cqw] min-w-0">
            <img
              src={logoSrc}
              alt={`${university.name || 'University'} logo`}
              referrerPolicy="no-referrer"
              className="w-[6.4cqw] h-[6.4cqw] object-contain shrink-0"
            />
            <div className="min-w-0">
              <div
                className="font-[Plus_Jakarta_Sans] font-extrabold text-[2.2cqw] leading-tight truncate"
                style={{ color: accent }}
              >
                {(university.name || 'University Name').toUpperCase()}
              </div>
              {university.shortName && (
                <div className="text-[1.25cqw] font-semibold tracking-wider text-[#5D5356]">
                  {university.shortName.toUpperCase()} · CREDENTIAL VERIFICATION
                </div>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className="font-[Plus_Jakarta_Sans] font-bold text-[1.55cqw] tracking-[0.05em]"
              style={{ color: accent }}
            >
              OFFICIAL STUDENT CARD
            </div>
            <div className="font-mono text-[1.4cqw] text-[#5D5356] tabular-nums mt-[0.25cqw]">
              ID {data.studentId || '—'}
            </div>
          </div>
        </div>

        {/* Middle Content */}
        <div
          className={`flex-1 px-[4%] py-[2%] grid ${
            design.showQrCode ? 'grid-cols-[1fr_27%]' : 'grid-cols-[1fr_24%]'
          } gap-[3cqw] items-stretch`}
        >
          <div className="flex flex-col justify-between min-w-0">
            <p className="text-[1.45cqw] leading-[1.42] text-[#2A2225]">
              This card certifies that the bearer is a currently enrolled student at{' '}
              <span className="font-semibold">{university.name || 'the university'}</span> for the
              stated academic period. It remains institutional property and must be returned if
              found.
            </p>

            <div>
              <div className="text-[1.2cqw] font-bold tracking-[0.06em] text-[#5D5356]">
                INSTITUTION ADDRESS &amp; CONTACT
              </div>
              {university.address && (
                <div className="text-[1.42cqw] font-medium text-[#181315] mt-[0.2cqw] line-clamp-2">
                  {university.address}
                </div>
              )}
              {contactLine && (
                <div
                  className="font-mono text-[1.32cqw] mt-[0.25cqw] truncate"
                  style={{ color: accent }}
                >
                  {contactLine}
                </div>
              )}
            </div>

            <div className="bg-[#F7F4F1] border border-[#DDD6D0] rounded-[0.9cqw] px-[1.6cqw] py-[1.05cqw]">
              <div className="grid grid-cols-3 gap-[1.2cqw]">
                <div className="min-w-0">
                  <div className="text-[1.12cqw] font-semibold text-[#5D5356]">
                    ENROLLMENT TERM
                  </div>
                  <div className="font-mono font-bold text-[1.5cqw] text-[#181315] truncate tabular-nums">
                    {data.academicTerm || '—'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[1.12cqw] font-semibold text-[#5D5356]">ISSUE DATE</div>
                  <div className="font-mono font-bold text-[1.5cqw] text-[#181315] truncate tabular-nums">
                    {formatCardDate(data.issueDate)}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[1.12cqw] font-semibold text-[#5D5356]">EXPIRATION DATE</div>
                  <div
                    className="font-mono font-bold text-[1.5cqw] truncate tabular-nums"
                    style={{ color: accent }}
                  >
                    {formatCardDate(data.expirationDate)}
                  </div>
                </div>
              </div>
              <div className="mt-[0.75cqw] pt-[0.65cqw] border-t border-[#DDD6D0] text-[1.28cqw] text-[#5D5356] tabular-nums truncate">
                DOB: {formatCardDate(data.dateOfBirth)} · Emergency: {data.emergencyPhone || '—'}
              </div>
            </div>
          </div>

          {/* Right Column: Optional QR Code & Registrar Signature */}
          <div className="flex flex-col justify-between items-center">
            {design.showQrCode ? (
              <QrBlock studentId={data.studentId} sizeClass="w-[17.2cqw] h-[17.2cqw]" />
            ) : (
              <div className="w-full flex-1 flex items-center justify-center border border-dashed border-[#DDD6D0] rounded-[0.9cqw] p-[1.5cqw] text-center">
                <span className="text-[1.3cqw] text-[#7A6F72]">
                  {university.shortName || 'OFFICIAL'} · {data.academicYear || 'CURRENT'}
                </span>
              </div>
            )}

            <div className="w-full text-center mt-[1cqw]">
              <svg viewBox="0 0 160 32" className="w-[78%] mx-auto h-auto" aria-hidden="true">
                <path
                  d="M14 22 C35 4, 52 30, 74 16 C92 5, 114 26, 146 12"
                  fill="none"
                  stroke={accent}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
              <div className="border-t border-[#9E9396] pt-[0.4cqw] text-[1.2cqw] font-semibold text-[#5D5356] truncate">
                Registrar, {university.shortName || university.name || 'University'}
              </div>
            </div>
          </div>
        </div>

        {/* Optional Scannable Code-128B Barcode Footer */}
        {design.showBarcode && (
          <div className="mx-[4%] pt-[1.2%] pb-[1.6%] border-t border-[#DDD6D0] flex flex-col items-center">
            <BarcodeBlock studentId={data.studentId} isPortrait={false} />
          </div>
        )}
      </div>

      {design.template !== 'minimal' && (
        <div className="w-full h-[2.1%]" style={{ backgroundColor: accent }} />
      )}
    </div>
  );
}

export const StudentIdCardPreview: React.FC<StudentIdCardPreviewProps> = ({ data, viewMode }) => {
  const showFront = viewMode === 'both' || viewMode === 'front';
  const showBack = viewMode === 'both' || viewMode === 'back';
  const isPortrait = data.design.orientation === 'portrait';

  const dimLabel = isPortrait ? 'CR-80 Portrait · 53.98 × 85.6 mm' : 'CR-80 · 85.6 × 53.98 mm';

  if (isPortrait && viewMode === 'both') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-[680px] mx-auto">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium text-stone-700">Front Side</span>
            <span className="font-mono tabular-nums">53.98 × 85.6 mm</span>
          </div>
          <FrontCard data={data} />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium text-stone-700">Back Side</span>
            <span className="font-mono tabular-nums">Verification</span>
          </div>
          <BackCard data={data} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showFront && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium text-stone-700">Front Side</span>
            <span className="font-mono tabular-nums">{dimLabel}</span>
          </div>
          <div className={isPortrait ? 'max-w-[330px] mx-auto' : 'max-w-[560px] mx-auto'}>
            <FrontCard data={data} />
          </div>
        </div>
      )}

      {showBack && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-medium text-stone-700">Back Side</span>
            <span className="font-mono tabular-nums">Verification &amp; Institutional Record</span>
          </div>
          <div className={isPortrait ? 'max-w-[330px] mx-auto' : 'max-w-[560px] mx-auto'}>
            <BackCard data={data} />
          </div>
        </div>
      )}
    </div>
  );
};
