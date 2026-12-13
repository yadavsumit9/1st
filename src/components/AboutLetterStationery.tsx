import { useEffect, useRef, useState } from 'react';
import {
  ABOUT_LETTER_PALETTE,
  computeLetterUnfoldState,
  type AboutLetterContent,
} from '../utils/aboutLetter';
import { computeViewportProgress } from '../utils/aboutDifference';
import { BrandText } from './BrandText';

interface AboutLetterStationeryProps {
  content: AboutLetterContent['experience01'];
  isHindi: boolean;
  reducedMotion: boolean;
}

const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

export function AboutLetterStationery({
  content,
  isHindi,
  reducedMotion,
}: AboutLetterStationeryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const paperShellRef = useRef<HTMLDivElement>(null);
  const upperFoldRef = useRef<HTMLDivElement>(null);
  const creaseRef = useRef<HTMLDivElement>(null);

  const [readingRevealed, setReadingRevealed] = useState(reducedMotion);
  const [signatureRevealed, setSignatureRevealed] = useState(reducedMotion);
  const [unfoldDone, setUnfoldDone] = useState(reducedMotion);

  useEffect(() => {
    const containerEl = containerRef.current;
    const shellEl = paperShellRef.current;
    const foldEl = upperFoldRef.current;
    const creaseEl = creaseRef.current;
    if (!containerEl || !shellEl || !foldEl || !creaseEl) return;

    if (reducedMotion) {
      shellEl.style.transform = 'translate3d(0, 0px, 0) rotate(0deg)';
      foldEl.style.transform = 'perspective(1400px) rotateX(0deg)';
      creaseEl.style.opacity = '0.04';
      setReadingRevealed(true);
      setSignatureRevealed(true);
      setUnfoldDone(true);
      return;
    }

    let rafId: number | null = null;
    let revealedReading = false;
    let revealedSignature = false;
    let settled = false;

    const applyUnfold = () => {
      rafId = null;
      const rect = containerEl.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const vw = window.innerWidth || 1440;
      const progress = computeViewportProgress(rect.top, rect.height, vh);

      const state = computeLetterUnfoldState({
        viewportProgress: progress,
        viewportWidth: vw,
        reducedMotion: false,
      });

      shellEl.style.transform = `translate3d(0, ${state.arrivalTranslateYPx}px, 0) rotate(${state.deskTiltDeg}deg)`;
      foldEl.style.transform = `perspective(1400px) rotateX(${state.foldRotateXDeg}deg)`;
      creaseEl.style.opacity = String(state.creaseShadowOpacity);

      if ((state.readingRevealed || rect.top < vh * 1.1) && !revealedReading) {
        revealedReading = true;
        setReadingRevealed(true);
      }
      if ((state.signatureRevealed || rect.top < vh * 0.95) && !revealedSignature) {
        revealedSignature = true;
        setSignatureRevealed(true);
      }
      if (state.unfoldProgress >= 0.99 && !settled) {
        settled = true;
        setUnfoldDone(true);
      }
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(applyUnfold);
    };

    applyUnfold();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [reducedMotion]);

  const bodyFontClass = isHindi
    ? 'text-[16.5px] sm:text-[18px] leading-[1.82]'
    : 'font-family-serif text-[19.5px] min-[375px]:text-[20.5px] sm:text-[22px] lg:text-[22.5px] leading-[1.64] tracking-[0.004em]';

  const revealParagraphStyle = (delayMs: number) => ({
    opacity: readingRevealed || reducedMotion ? 1 : 0,
    transform:
      readingRevealed || reducedMotion
        ? 'translate3d(0, 0, 0)'
        : 'translate3d(0, 8px, 0)',
    transition: reducedMotion
      ? 'none'
      : `opacity 300ms ${EASE_OUT_EXPO} ${Math.min(delayMs, 220)}ms, transform 320ms ${EASE_OUT_EXPO} ${Math.min(delayMs, 220)}ms`,
  });

  return (
    <div
      id="about-personal-letter"
      ref={containerRef}
      data-testid="about-letter-container"
      data-letter-settled={unfoldDone ? 'true' : 'false'}
      className="relative w-full scroll-mt-[84px]"
    >
      {/* Restrained Stationery Paper Composition (Natural Depth, Warm Ivory, Zero Clutter) */}
      <div
        ref={paperShellRef}
        className="about-letter-sheet relative mx-auto w-full max-w-[600px] lg:max-w-none will-change-transform"
        style={{
          transformOrigin: 'center center',
          transition: reducedMotion
            ? 'none'
            : `box-shadow 700ms ${EASE_OUT_EXPO}`,
        }}
      >
        {/* Subtle Backing Sheet Edge (Quiet Physical Stationery Stack — Single Subtle Depth Cue) */}
        <div
          aria-hidden="true"
          className="hidden sm:block pointer-events-none absolute inset-0 translate-x-[5px] translate-y-[6px] rounded-[4px]"
          style={{
            backgroundColor: '#EFECE3',
            border: '1px solid rgba(7, 61, 73, 0.08)',
          }}
        />

        {/* Primary Warm Ivory Letter Sheet */}
        <article
          data-testid="about-letter-sheet"
          aria-label={content.stationeryHeader}
          className="about-paper-grain relative rounded-[4px] overflow-hidden"
          style={{
            backgroundColor: ABOUT_LETTER_PALETTE.letterSurface,
            border: '1px solid rgba(7, 61, 73, 0.13)',
            boxShadow:
              '0 1px 2px rgba(5, 45, 54, 0.04), 0 18px 44px -22px rgba(5, 45, 54, 0.16), 0 32px 64px -36px rgba(5, 45, 54, 0.10)',
          }}
        >
          {/* Upper Folded Stationery Panel (Unfolds smoothly along natural paper crease) */}
          <div
            ref={upperFoldRef}
            data-testid="about-letter-upper-fold"
            className="relative px-6 min-[375px]:px-7 sm:px-10 lg:px-11 pt-7 sm:pt-9 lg:pt-10 pb-6 sm:pb-7 origin-bottom will-change-transform"
            style={{
              transformStyle: 'preserve-3d',
              backfaceVisibility: 'hidden',
            }}
          >
            {/* Stationery Header Strip */}
            <div
              className="flex items-center justify-between gap-4 pb-5 mb-6 border-b"
              style={{ borderColor: ABOUT_LETTER_PALETTE.hairlineSoft }}
            >
              <span
                className="text-[10.5px] sm:text-[11px] font-bold tracking-[0.2em] uppercase"
                style={{ color: ABOUT_LETTER_PALETTE.deepTeal }}
              >
                {content.stationeryHeader}
              </span>
              <span
                className="text-[10.5px] sm:text-[11px] font-semibold tracking-[0.16em] uppercase tabular-nums shrink-0"
                style={{ color: ABOUT_LETTER_PALETTE.inkMuted }}
              >
                {content.stationeryFolio}
              </span>
            </div>

            {/* Salutation + Opening Two Paragraphs */}
            <div className="space-y-4 sm:space-y-5">
              <p
                className={
                  isHindi
                    ? 'font-display font-bold text-[19px] sm:text-[21px] text-[#073D49]'
                    : 'font-family-serif italic font-medium text-[24px] sm:text-[27px] leading-[1.3] text-[#0B6477]'
                }
                style={revealParagraphStyle(0)}
              >
                {content.letterSalutation}
              </p>

              <p
                className={`${bodyFontClass} text-[#073D49]`}
                style={revealParagraphStyle(80)}
              >
                {content.letterParagraphs[0]}
              </p>

              <p
                className={`${bodyFontClass} text-[#073D49] font-medium`}
                style={revealParagraphStyle(150)}
              >
                <BrandText text={content.letterParagraphs[1]} />
              </p>
            </div>
          </div>

          {/* Realistic Subtle Paper Fold Crease Seam */}
          <div
            ref={creaseRef}
            aria-hidden="true"
            className="h-[1px] w-full pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(7, 61, 73, 0.24) 14%, rgba(7, 61, 73, 0.28) 50%, rgba(7, 61, 73, 0.24) 86%, transparent 100%)',
              boxShadow: '0 4px 12px rgba(5, 45, 54, 0.14)',
              opacity: 0.04,
            }}
          />

          {/* Lower Stationery Body & Closing Signature */}
          <div className="px-6 min-[375px]:px-7 sm:px-10 lg:px-11 pt-6 sm:pt-7 pb-8 sm:pb-10 lg:pb-11 space-y-4 sm:space-y-5">
            <p
              className={`${bodyFontClass} text-[#073D49]`}
              style={revealParagraphStyle(220)}
            >
              {content.letterParagraphs[2]}
            </p>

            <p
              className={`${bodyFontClass} text-[#073D49]`}
              style={revealParagraphStyle(290)}
            >
              {content.letterParagraphs[3]}
            </p>

            <p
              className={`${bodyFontClass} text-[#0B6477] font-semibold`}
              style={revealParagraphStyle(350)}
            >
              {content.letterParagraphs[4]}
            </p>

            {/* Closing Sign-Off & Animated Brand Signature Stroke */}
            <footer
              className="pt-5 sm:pt-6 mt-2 border-t flex flex-col gap-1.5"
              style={{
                borderColor: ABOUT_LETTER_PALETTE.hairlineSoft,
                ...revealParagraphStyle(410),
              }}
            >
              <p
                className={
                  isHindi
                    ? 'text-[14.5px] font-medium text-[#465D63]'
                    : 'font-family-serif italic text-[19px] sm:text-[20.5px] text-[#465D63]'
                }
              >
                {content.letterSignOff}
              </p>

              <div className="inline-flex flex-col items-start pt-0.5">
                <span
                  data-testid="about-letter-signature"
                  className="font-display font-extrabold text-[26px] sm:text-[30px] leading-none tracking-[-0.03em] text-[#052D36]"
                >
                  <BrandText text={content.letterBrandName} />
                </span>

                {/* Hand-Drawn Style Peach Pink Signature Stroke Reveal */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 156 14"
                  fill="none"
                  className="w-[122px] sm:w-[140px] h-[12px] mt-1 overflow-visible"
                >
                  <path
                    d="M2 9.5C34 4.2 82 2.8 153 6.4"
                    stroke={ABOUT_LETTER_PALETTE.peachPink}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    className={`about-signature-stroke ${
                      signatureRevealed || reducedMotion
                        ? 'about-signature-drawn'
                        : ''
                    }`}
                  />
                </svg>
              </div>

              <p
                className="pt-1 text-[11.5px] sm:text-[12px] font-bold tracking-[0.12em] uppercase"
                style={{ color: ABOUT_LETTER_PALETTE.deepTeal }}
              >
                {content.letterTagline}
              </p>
            </footer>
          </div>
        </article>
      </div>
    </div>
  );
}
