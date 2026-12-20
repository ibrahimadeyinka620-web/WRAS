import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowDown,
  Check,
  Mic,
  PenLine,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  History,
} from 'lucide-react';
import { WardNoteLogo } from './WardNoteLogo';
import heroWardMorning from '../assets/images/hero_ward_morning_1797672504012.jpg';
import clinicalRoundNotes from '../assets/images/clinical_round_notes_1797672505883.jpg';
import careReviewDetail from '../assets/images/care_review_detail_1797672507162.jpg';

interface LandingPageProps {
  onEnterApp: () => void;
}

type WalkthroughStepId = 'speak' | 'structure' | 'review' | 'save';

interface WalkthroughStep {
  id: WalkthroughStepId;
  num: string;
  label: string;
  title: string;
  description: string;
}

const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 'speak',
    num: '01',
    label: 'Speak naturally',
    title: 'Say the update the way you think at the bedside.',
    description:
      'No rigid forms while walking between beds. Dictate or type a quick round note in plain everyday words—WardNote holds onto your exact original quote so nothing is ever lost.',
  },
  {
    id: 'structure',
    num: '02',
    label: 'Organized draft',
    title: 'Untangles the spoken note into quiet, honest fields.',
    description:
      'Observations, symptoms, measurements, follow-up tasks, and uncertainties are neatly separated. Anything you did not say stays blank—never filled in by guesswork.',
  },
  {
    id: 'review',
    num: '03',
    label: 'Doctor reviews',
    title: 'Nothing reaches the chart until a doctor reads it.',
    description:
      'Every draft waits clearly stamped “PENDING REVIEW — NOT SAVED.” Fix any line inline, confirm whether extracted fields should update the record, or skip and discard safely.',
  },
  {
    id: 'save',
    num: '04',
    label: 'Approved & logged',
    title: 'Saved only on your click—and undoable in one step.',
    description:
      'Approval updates the patient card, detail history, and activity log together. Made a mistake? Undo restores the exact previous note and metrics without touching older history.',
  },
];

const WAVEFORM_HEIGHTS = [34, 58, 86, 44, 96, 62, 38, 78, 100, 52, 72, 40, 88, 60, 32, 68, 48, 82, 42, 54, 30];

/** Lightweight IntersectionObserver hook for compositor-only scroll reveals */
function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.14, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

export function LandingPage({ onEnterApp }: LandingPageProps) {
  const [activeStep, setActiveStep] = useState<WalkthroughStepId>('speak');
  const [scrollY, setScrollY] = useState(0);

  const realityReveal = useRevealOnScroll<HTMLElement>();
  const flowReveal = useRevealOnScroll<HTMLElement>();
  const safetyReveal = useRevealOnScroll<HTMLElement>();
  const ctaReveal = useRevealOnScroll<HTMLElement>();

  // Subtle capped parallax drift for hero editorial photo
  useEffect(() => {
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setScrollY(Math.min(window.scrollY || 0, 520));
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const currentStep =
    WALKTHROUGH_STEPS.find((s) => s.id === activeStep) ?? WALKTHROUGH_STEPS[0];
  const currentStepIndex = WALKTHROUGH_STEPS.findIndex((s) => s.id === activeStep);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBF8] text-[#0C1B24] selection:bg-[#04546E]/15 selection:text-[#04546E]">
      {/* Compact Sticky Top Stack: honest demo strip + 3-zone editorial header */}
      <div className="sticky top-0 z-40">
        <div
          role="region"
          aria-label="Demo safety notice"
          className="bg-[#FFFBEB] border-b border-amber-200/90 text-amber-950"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-center gap-2 text-[11px] font-semibold tracking-wider uppercase whitespace-nowrap overflow-hidden">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
            <span>Demo data — not for real patients</span>
          </div>
        </div>

        <header className="bg-[#FBFBF8]/92 backdrop-blur-md border-b border-[#DCE5E9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Brand Lockup (logo + single wordmark) */}
            <a
              href="#top"
              className="flex items-center gap-2.5 shrink-0 group focus-visible:outline-offset-4"
              aria-label="WardNote overview"
            >
              <WardNoteLogo
                size="md"
                className="transition-transform duration-200 group-hover:scale-[1.04]"
              />
              <span className="font-display text-lg font-bold tracking-tight text-[#0C1B24] whitespace-nowrap">
                WardNote
              </span>
            </a>

            {/* Zone 2: Minimal text links */}
            <nav
              aria-label="Overview sections"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3D525E]"
            >
              <a href="#why" className="wn-nav-link whitespace-nowrap hover:text-[#04546E] transition-colors">
                Why WardNote
              </a>
              <a href="#workflow" className="wn-nav-link whitespace-nowrap hover:text-[#04546E] transition-colors">
                How It Works
              </a>
              <a href="#safeguards" className="wn-nav-link whitespace-nowrap hover:text-[#04546E] transition-colors">
                Safeguards
              </a>
              <a href="#inside" className="wn-nav-link whitespace-nowrap hover:text-[#04546E] transition-colors">
                Live Space
              </a>
            </nav>

            {/* Zone 3: Single Primary Action */}
            <button
              type="button"
              onClick={onEnterApp}
              className="shrink-0 min-h-[40px] px-4 sm:px-5 rounded-lg bg-[#04546E] hover:bg-[#033E52] active:scale-[0.985] text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-all duration-150 shadow-xs"
            >
              <span>Open Live Demo</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </header>
      </div>

      <main id="top" className="flex-1">
        {/* SECTION 1 — ASYMMETRIC EDITORIAL HERO */}
        <section className="wn-paper-grid relative overflow-hidden border-b border-[#DCE5E9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 lg:pt-20 pb-14 sm:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left 7 Cols: Expressive Fraunces Typography */}
              <div className="lg:col-span-7 space-y-7">
                <p className="wn-enter-1 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-[#04546E]">
                  Ward-Round Voice Notebook
                </p>

                <h1 className="wn-enter-2 font-editorial font-medium text-[#0C1B24] tracking-[-0.03em] leading-[1.03] text-[clamp(2.65rem,5.2vw,4.7rem)] max-w-[14ch]">
                  Speak the care. Keep the doctor{' '}
                  <em className="italic font-normal text-[#04546E]">
                    in charge.
                  </em>
                </h1>

                <p className="wn-enter-3 text-base sm:text-lg text-[#415763] leading-[1.68] max-w-[54ch]">
                  Hospital rounds move fast, and no patient should ever have a detail missed or guessed. WardNote turns a doctor’s spoken note into a neat draft they review and approve themselves—keeping every record honest, clear, and deeply human.
                </p>

                <div className="wn-enter-4 flex flex-wrap items-center gap-x-6 gap-y-4 pt-1">
                  <button
                    type="button"
                    onClick={onEnterApp}
                    className="group min-h-[52px] px-7 rounded-xl bg-[#04546E] hover:bg-[#033E52] active:scale-[0.985] text-white text-[15px] font-semibold inline-flex items-center gap-2.5 whitespace-nowrap shadow-sm transition-all duration-150"
                  >
                    <span>Enter WardNote</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>

                  <a
                    href="#workflow"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#04546E] hover:text-[#033E52] border-b border-[#04546E]/35 hover:border-[#04546E] pb-0.5 transition-colors whitespace-nowrap"
                  >
                    <span>See how a round flows</span>
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                {/* Unboxed honest metadata strip — zero pills */}
                <p className="wn-enter-4 pt-3 border-t border-[#DCE5E9] text-xs font-medium text-[#566C78] flex flex-wrap items-center gap-x-2.5 gap-y-1 max-w-[54ch]">
                  <span>Fictional demo patients</span>
                  <span aria-hidden="true" className="text-[#9AB1BC]">·</span>
                  <span>Doctor approval required</span>
                  <span aria-hidden="true" className="text-[#9AB1BC]">·</span>
                  <span>Nothing saved automatically</span>
                </p>
              </div>

              {/* Right 5 Cols: Editorial Photograph + Subtle Grounded Draft Anchor */}
              <div className="lg:col-span-5 wn-enter-media">
                <div className="relative">
                  <div
                    className="relative aspect-[4/3] sm:aspect-[5/4] lg:aspect-[4/4.35] rounded-2xl overflow-hidden border border-[#CFDCE2] bg-[#E8F1F4] shadow-[0_24px_56px_-28px_rgba(3,60,80,0.38)]"
                    style={{
                      transform: `translate3d(0, ${scrollY * -0.045}px, 0)`,
                      willChange: 'transform',
                    }}
                  >
                    <img
                      src={heroWardMorning}
                      alt="A sunlit modern hospital corridor with calm teal archways and a doctor walking quietly during morning rounds"
                      className="w-full h-full object-cover object-center"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#033C50]/35 via-transparent to-transparent pointer-events-none"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Quiet anchored note card demonstrating the real core rule */}
                  <div
                    className="mt-4 sm:mt-0 sm:absolute sm:-bottom-5 sm:-left-6 bg-white/95 backdrop-blur-sm border border-[#D4E0E6] rounded-xl px-4 py-3.5 shadow-[0_14px_34px_-16px_rgba(3,60,80,0.28)] max-w-[290px]"
                    style={{
                      transform: `translate3d(0, ${scrollY * 0.025}px, 0)`,
                      willChange: 'transform',
                    }}
                  >
                    <div className="flex items-center justify-between gap-4 border-b border-[#E5ECEF] pb-2 mb-2">
                      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-amber-800">
                        Pending Review · Not Saved
                      </span>
                      <WardNoteLogo size="sm" className="!w-5 !h-5 !rounded-[5px]" />
                    </div>
                    <p className="text-sm font-semibold text-[#0C1B24] leading-snug">
                      Musa Bello · Bed 1
                    </p>
                    <p className="text-xs text-[#4C626E] mt-0.5 leading-relaxed">
                      Morning note drafted from voice. Waiting for a doctor to approve.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Signature kinetic ECG-to-checkmark line graphic */}
            <div className="mt-14 lg:mt-20 pt-2" aria-hidden="true">
              <svg
                viewBox="0 0 1200 72"
                fill="none"
                className="w-full h-12 sm:h-16 text-[#04546E]"
                preserveAspectRatio="none"
              >
                <line
                  x1="0"
                  y1="40"
                  x2="1200"
                  y2="40"
                  stroke="#D3E0E6"
                  strokeWidth="1"
                />
                <path
                  d="M 0 40 L 240 40 L 266 40 L 284 26 L 302 54 L 322 14 L 344 58 L 364 34 L 382 40 L 710 40 L 732 40 L 748 28 L 764 52 L 782 18 L 800 50 L 818 40 L 1068 40 L 1084 52 L 1112 20 L 1126 40 L 1200 40"
                  stroke="#C7D9E0"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 0 40 L 240 40 L 266 40 L 284 26 L 302 54 L 322 14 L 344 58 L 364 34 L 382 40 L 710 40 L 732 40 L 748 28 L 764 52 L 782 18 L 800 50 L 818 40 L 1068 40 L 1084 52 L 1112 20 L 1126 40 L 1200 40"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="wn-ecg-path"
                />
              </svg>
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em] text-[#5B727E] mt-1">
                <span>Bedside voice</span>
                <span className="hidden sm:inline">Structured draft</span>
                <span>Doctor approved</span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2 — THE HUMAN REALITY (Deep Petrol-Teal Full-Bleed Contrast Band) */}
        <section
          id="why"
          ref={realityReveal.ref}
          className="bg-[#04455B] text-[#F4F8FA] py-20 sm:py-28 scroll-mt-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div
              className={`grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start wn-reveal ${
                realityReveal.visible ? 'is-visible' : ''
              }`}
            >
              {/* Left 6 cols: Tactile still-life image + editorial pull quote */}
              <div className="lg:col-span-6 space-y-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9DD1E2]">
                  01 · Why WardNote exists
                </p>

                <h2 className="font-editorial font-normal text-white text-[clamp(1.9rem,3.3vw,2.9rem)] leading-[1.14] tracking-[-0.025em]">
                  During busy rounds, doctors carry dozens of lives in their heads—and tired hands make it easy for a small detail to slip through.
                </h2>

                <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-white/15 bg-[#033647] max-w-xl">
                  <img
                    src={clinicalRoundNotes}
                    alt="A calm bedside table with a dark teal stethoscope, blank cream linen notebook, silver pen, and glass of water in morning light"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
              </div>

              {/* Right 6 cols: Three quiet hairline-ruled truths */}
              <div className="lg:col-span-6 lg:pl-6 lg:pt-9">
                <p className="text-base text-[#CCE1E8] leading-[1.7] max-w-[50ch] mb-10">
                  WardNote slows down the one moment that matters most—between hearing an update and committing it to a patient’s chart.
                </p>

                <ol className="divide-y divide-white/15 border-y border-white/15">
                  <li className="py-7 flex gap-6 items-start">
                    <span className="font-mono text-xs text-[#9DD1E2] pt-1 shrink-0 tabular-nums">
                      01
                    </span>
                    <div>
                      <h3 className="font-editorial text-xl sm:text-2xl text-white font-medium tracking-[-0.01em]">
                        Speak in plain words
                      </h3>
                      <p className="mt-2 text-sm sm:text-[15px] text-[#C5DCE3] leading-relaxed max-w-[46ch]">
                        No hunting through checkboxes between patients. Share what changed in everyday language while the memory is still fresh.
                      </p>
                    </div>
                  </li>

                  <li className="py-7 flex gap-6 items-start">
                    <span className="font-mono text-xs text-[#9DD1E2] pt-1 shrink-0 tabular-nums">
                      02
                    </span>
                    <div>
                      <h3 className="font-editorial text-xl sm:text-2xl text-white font-medium tracking-[-0.01em]">
                        Never fills in silence
                      </h3>
                      <p className="mt-2 text-sm sm:text-[15px] text-[#C5DCE3] leading-relaxed max-w-[46ch]">
                        Missing medication, weight, or follow-up dates stay honestly marked “Not recorded.” It never invents a fact you didn’t say.
                      </p>
                    </div>
                  </li>

                  <li className="py-7 flex gap-6 items-start">
                    <span className="font-mono text-xs text-[#9DD1E2] pt-1 shrink-0 tabular-nums">
                      03
                    </span>
                    <div>
                      <h3 className="font-editorial text-xl sm:text-2xl text-white font-medium tracking-[-0.01em]">
                        Always waits for you
                      </h3>
                      <p className="mt-2 text-sm sm:text-[15px] text-[#C5DCE3] leading-relaxed max-w-[46ch]">
                        Every draft is held aside until a real doctor reads it, corrects any line they wish, and intentionally presses Approve &amp; Save.
                      </p>
                    </div>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3 — INTERACTIVE 4-STEP WALKTHROUGH */}
        <section
          id="workflow"
          ref={flowReveal.ref}
          className="bg-[#FBFBF8] py-20 sm:py-28 border-b border-[#DCE5E9] scroll-mt-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div
              className={`max-w-3xl mb-12 sm:mb-14 wn-reveal ${
                flowReveal.visible ? 'is-visible' : ''
              }`}
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#04546E] mb-4">
                02 · How a round flows
              </p>
              <h2 className="font-editorial font-medium text-[#0C1B24] text-[clamp(2rem,3.8vw,3.3rem)] leading-[1.08] tracking-[-0.025em]">
                From a spoken update to an{' '}
                <em className="italic font-normal text-[#04546E]">
                  approved
                </em>{' '}
                chart—step by step.
              </h2>
            </div>

            {/* Interactive Stepper Tabs with sliding hairline */}
            <div
              role="tablist"
              aria-label="WardNote workflow walkthrough"
              className="grid grid-cols-2 lg:grid-cols-4 border-y border-[#CFDCE2] mb-10 sm:mb-12"
            >
              {WALKTHROUGH_STEPS.map((step, idx) => {
                const isSelected = step.id === activeStep;
                return (
                  <button
                    key={step.id}
                    type="button"
                    role="tab"
                    id={`tab-${step.id}`}
                    aria-selected={isSelected}
                    aria-controls={`panel-${step.id}`}
                    onClick={() => setActiveStep(step.id)}
                    className={`relative text-left px-4 sm:px-5 py-4 sm:py-5 transition-colors cursor-pointer focus-visible:outline-offset-[-2px] ${
                      idx > 0 ? 'lg:border-l border-[#DCE5E9]' : ''
                    } ${idx % 2 === 1 ? 'border-l border-[#DCE5E9] lg:border-l' : ''} ${
                      idx >= 2 ? 'border-t lg:border-t-0 border-[#DCE5E9]' : ''
                    } ${
                      isSelected
                        ? 'bg-[#EAF4F7]/75 text-[#04546E]'
                        : 'hover:bg-[#F3F7F8] text-[#4C626E]'
                    }`}
                  >
                    <span className="font-mono text-[11px] block mb-1 tracking-wider tabular-nums opacity-80">
                      {step.num}
                    </span>
                    <span className="font-display text-sm sm:text-[15px] font-semibold block">
                      {step.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 right-0 bottom-0 h-[2.5px] bg-[#04546E] transition-transform duration-300 origin-left ${
                        isSelected ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Active Walkthrough Panel */}
            <div
              key={currentStep.id}
              id={`panel-${currentStep.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${currentStep.id}`}
              className="wn-step-panel grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center"
            >
              {/* Left 5 cols: Editorial step narrative */}
              <div className="lg:col-span-5 space-y-5">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#5B727E] tabular-nums">
                  Step {currentStep.num} of 04 · Musa Bello · Bed 1
                </p>
                <h3 className="font-editorial text-2xl sm:text-[2rem] text-[#0C1B24] leading-[1.16] tracking-[-0.02em]">
                  {currentStep.title}
                </h3>
                <p className="text-[15px] sm:text-base text-[#415763] leading-[1.7] max-w-[44ch]">
                  {currentStep.description}
                </p>

                <div className="pt-2 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      const next =
                        WALKTHROUGH_STEPS[(currentStepIndex + 1) % WALKTHROUGH_STEPS.length];
                      setActiveStep(next.id);
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#04546E] hover:text-[#033E52] border-b border-[#04546E]/35 hover:border-[#04546E] pb-0.5 transition-colors"
                  >
                    <span>
                      {currentStepIndex < WALKTHROUGH_STEPS.length - 1
                        ? `Next: ${WALKTHROUGH_STEPS[currentStepIndex + 1].label}`
                        : 'Replay from Step 01'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Right 7 cols: Tactile preview of the actual WardNote stage */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-[#CFDCE2] bg-white p-6 sm:p-8 shadow-[0_18px_48px_-30px_rgba(3,60,80,0.3)] min-h-[290px] flex flex-col justify-between">
                  {activeStep === 'speak' && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between gap-3 border-b border-[#E5ECEF] pb-3">
                        <div className="flex items-center gap-2.5 text-sm font-semibold text-[#0C1B24]">
                          <Mic className="w-4 h-4 text-[#04546E]" aria-hidden="true" />
                          <span>Spoken round note · Example</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#5B727E] tabular-nums">
                          Musa Bello · Bed 1
                        </span>
                      </div>

                      <blockquote className="font-editorial italic text-xl sm:text-2xl text-[#0C1B24] leading-[1.48]">
                        “Musa looks more comfortable today and says his pain is lower than yesterday. Keep his follow-up check scheduled for December 20.”
                      </blockquote>

                      {/* Kinetic calm voice waveform */}
                      <div className="flex items-center gap-1 h-9 pt-1" aria-hidden="true">
                        {WAVEFORM_HEIGHTS.map((h, i) => (
                          <span
                            key={i}
                            className="wn-wave-bar w-1.5 rounded-full bg-[#04546E]/75"
                            style={{
                              height: `${Math.round((h / 100) * 32)}px`,
                              animationDelay: `${(i * 0.09).toFixed(2)}s`,
                            }}
                          />
                        ))}
                        <span className="ml-3 font-mono text-[11px] text-[#5B727E] uppercase tracking-wider">
                          Preserved verbatim
                        </span>
                      </div>
                    </div>
                  )}

                  {activeStep === 'structure' && (
                    <div className="space-y-5">
                      <div className="flex items-center justify-between gap-3 border-b border-[#E5ECEF] pb-3">
                        <span className="text-sm font-semibold text-[#0C1B24]">
                          Structured Note Draft
                        </span>
                        <span className="font-mono text-[11px] text-amber-800 uppercase tracking-wider">
                          Draft only · Not saved
                        </span>
                      </div>

                      <dl className="divide-y divide-[#EEF3F5] text-sm">
                        <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                          <dt className="sm:col-span-4 font-mono text-[11px] uppercase tracking-wider text-[#5B727E]">
                            Observations
                          </dt>
                          <dd className="sm:col-span-8 text-[#0C1B24] font-medium">
                            Patient appears more comfortable today.
                          </dd>
                        </div>
                        <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                          <dt className="sm:col-span-4 font-mono text-[11px] uppercase tracking-wider text-[#5B727E]">
                            Reported change
                          </dt>
                          <dd className="sm:col-span-8 text-[#0C1B24] font-medium">
                            Patient reports lower pain than yesterday.
                          </dd>
                        </div>
                        <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                          <dt className="sm:col-span-4 font-mono text-[11px] uppercase tracking-wider text-[#5B727E]">
                            Current medication
                          </dt>
                          <dd className="sm:col-span-8 text-[#64748B] italic">
                            Not recorded.
                          </dd>
                        </div>
                        <div className="py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                          <dt className="sm:col-span-4 font-mono text-[11px] uppercase tracking-wider text-[#5B727E]">
                            Follow-up date
                          </dt>
                          <dd className="sm:col-span-8 text-[#0C1B24] font-medium tabular-nums">
                            December 20, 2026
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}

                  {activeStep === 'review' && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/80 -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 px-6 sm:px-8 py-3.5 rounded-t-2xl">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-amber-900">
                          PENDING REVIEW — NOT SAVED
                        </span>
                        <span className="font-mono text-[11px] text-amber-800">
                          Musa Bello · Bed 1
                        </span>
                      </div>

                      <p className="text-sm text-[#415763] leading-relaxed">
                        The doctor reads the original spoken note beside the structured fields, edits anything inaccurate inline, and chooses explicitly what happens next.
                      </p>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#04546E] text-white text-sm font-semibold">
                          <Check className="w-4 h-4" aria-hidden="true" />
                          Approve &amp; Save
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CFDCE2] text-[#0C1B24] text-sm font-semibold">
                          <PenLine className="w-4 h-4 text-[#04546E]" aria-hidden="true" />
                          Edit inline
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-[#5B727E] text-sm font-semibold">
                          Skip &amp; discard
                        </span>
                      </div>
                    </div>
                  )}

                  {activeStep === 'save' && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 bg-emerald-50/80 -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 px-6 sm:px-8 py-3.5 rounded-t-2xl">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-emerald-900 inline-flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          APPROVED AND SAVED
                        </span>
                        <span className="font-mono text-[11px] text-emerald-800">
                          Undo available
                        </span>
                      </div>

                      <div className="space-y-3 text-sm">
                        <div className="flex items-start justify-between gap-4 border-b border-[#EEF3F5] pb-3">
                          <div>
                            <p className="font-semibold text-[#0C1B24]">
                              Dashboard &amp; patient record updated
                            </p>
                            <p className="text-[#4C626E] text-xs mt-0.5">
                              Musa Bello (Bed 1) · Previous notes preserved in history
                            </p>
                          </div>
                          <span className="font-mono text-[11px] text-[#5B727E] shrink-0">
                            Synced
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-xs text-[#4C626E]">
                            Recorded in the searchable Activity Log newest-first.
                          </p>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#04546E] shrink-0">
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            Undo restores prior record
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="pt-5 mt-5 border-t border-[#EEF3F5] flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                    <span>Illustrative fictional demo flow</span>
                    <span>Weight: 68 kg · Med: Not recorded.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4 — BUILT AROUND RESTRAINT (Asymmetric Bento Editorial Layout) */}
        <section
          id="safeguards"
          ref={safetyReveal.ref}
          className="bg-[#F3F7F8] py-20 sm:py-28 border-b border-[#DCE5E9] scroll-mt-24"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div
              className={`max-w-3xl mb-12 sm:mb-14 wn-reveal ${
                safetyReveal.visible ? 'is-visible' : ''
              }`}
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#04546E] mb-4">
                03 · Built around restraint
              </p>
              <h2 className="font-editorial font-medium text-[#0C1B24] text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.1] tracking-[-0.025em]">
                Quiet safeguards where carelessness would hurt most.
              </h2>
            </div>

            <div
              className={`grid grid-cols-1 lg:grid-cols-12 gap-5 wn-reveal ${
                safetyReveal.visible ? 'is-visible' : ''
              }`}
            >
              {/* Featured Photo + Primary Promise (7 cols) */}
              <div className="lg:col-span-7 bg-white border border-[#D4E0E6] rounded-2xl overflow-hidden flex flex-col">
                <div className="aspect-[16/9] overflow-hidden bg-[#EAF4F7]">
                  <img
                    src={careReviewDetail}
                    alt="Doctor's hands holding a pen and reviewing a clean paper chart on a clipboard near a sunlit hospital window"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="inline-flex items-center gap-2 text-[#04546E]">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] font-medium">
                        Explicit human approval
                      </span>
                    </div>
                    <h3 className="font-editorial text-2xl sm:text-[1.75rem] text-[#0C1B24] leading-tight">
                      Never overwrites what you already know
                    </h3>
                    <p className="text-[15px] text-[#415763] leading-relaxed max-w-[54ch]">
                      Empty or uncertain extractions never replace saved weight, medication, or next-checkup dates. You decide field by field before anything changes.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column Stacked Restraint Promises (5 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <div className="bg-white border border-[#D4E0E6] rounded-2xl p-6 sm:p-7 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <RotateCcw className="w-4 h-4 text-[#04546E]" aria-hidden="true" />
                    <h3 className="font-editorial text-xl sm:text-2xl text-[#0C1B24] leading-snug">
                      Undo every single save
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#415763] leading-relaxed">
                      Roll back the most recent approved transaction to restore the exact prior note and affected fields—without losing unrelated history.
                    </p>
                  </div>
                  <p className="font-mono text-[11px] text-[#5B727E] uppercase tracking-wider pt-2 border-t border-[#EDF2F4]">
                    Scoped transaction rollback
                  </p>
                </div>

                <div className="bg-white border border-[#D4E0E6] rounded-2xl p-6 sm:p-7 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <History className="w-4 h-4 text-[#04546E]" aria-hidden="true" />
                    <h3 className="font-editorial text-xl sm:text-2xl text-[#0C1B24] leading-snug">
                      Every decision stays visible
                    </h3>
                    <p className="text-sm sm:text-[15px] text-[#415763] leading-relaxed">
                      Approvals, inline edits, skipped drafts, and undos appear newest-first in the Activity Log—searchable by patient and showing before and after.
                    </p>
                  </div>
                  <p className="font-mono text-[11px] text-[#5B727E] uppercase tracking-wider pt-2 border-t border-[#EDF2F4]">
                    Three fictional demo patients
                  </p>
                </div>
              </div>
            </div>

            {/* Honest fictional roster line */}
            <div className="mt-10 pt-6 border-t border-[#CFDCE2] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-[#415763]">
              <p>
                Explore safely with fictional patients:{' '}
                <strong className="font-semibold text-[#0C1B24]">Musa Bello</strong> (Bed 1),{' '}
                <strong className="font-semibold text-[#0C1B24]">Ada Eze</strong> (Bed 2), and{' '}
                <strong className="font-semibold text-[#0C1B24]">Tunde Balogun</strong> (Bed 3).
              </p>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#5B727E] whitespace-nowrap">
                Reset demo anytime
              </span>
            </div>
          </div>
        </section>

        {/* SECTION 5 — EMOTIONAL CLOSING INVITATION */}
        <section
          id="inside"
          ref={ctaReveal.ref}
          className="wn-paper-grid py-24 sm:py-32 scroll-mt-24"
        >
          <div
            className={`max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-7 wn-reveal ${
              ctaReveal.visible ? 'is-visible' : ''
            }`}
          >
            <div className="flex justify-center">
              <WardNoteLogo
                size="xl"
                className="shadow-[0_18px_36px_-12px_rgba(4,84,110,0.45)]"
              />
            </div>

            <h2 className="font-editorial font-medium text-[#0C1B24] text-[clamp(2.25rem,4.4vw,3.85rem)] leading-[1.06] tracking-[-0.03em]">
              Care belongs in{' '}
              <em className="italic font-normal text-[#04546E]">
                human hands.
              </em>
            </h2>

            <p className="text-base sm:text-lg text-[#415763] leading-[1.68] max-w-[46ch] mx-auto">
              Step into the live WardNote notebook, dictate or type a fictional bedside note, review every field yourself, and stay completely in charge of what gets saved.
            </p>

            <div className="pt-2 flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={onEnterApp}
                className="group min-h-[54px] px-8 rounded-xl bg-[#04546E] hover:bg-[#033E52] active:scale-[0.985] text-white text-[15px] font-semibold inline-flex items-center gap-2.5 shadow-sm transition-all duration-150"
              >
                <span>Open Live Demo</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#5B727E]">
                No sign-in required · Browser demo storage only
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-white border-t border-[#DCE5E9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <WardNoteLogo size="sm" />
            <div>
              <span className="font-display text-sm font-bold text-[#0C1B24] block leading-tight">
                WardNote
              </span>
              <span className="text-xs text-[#5B727E]">
                Speak the care. Check the facts. Keep the doctor in charge.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5B727E]">
            <a href="#why" className="hover:text-[#04546E] transition-colors">
              Why
            </a>
            <a href="#workflow" className="hover:text-[#04546E] transition-colors">
              Workflow
            </a>
            <a href="#safeguards" className="hover:text-[#04546E] transition-colors">
              Safeguards
            </a>
            <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
            <span>Fictional demo data only — not for real patients</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
