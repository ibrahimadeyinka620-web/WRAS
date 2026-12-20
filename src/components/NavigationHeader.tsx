import { LayoutDashboard, Users, ClipboardCheck, Clock, RotateCcw, ArrowUpRight } from 'lucide-react';
import { WardNoteLogo } from './WardNoteLogo';
import type { ActiveScreen } from '../types/patient';

interface NavigationHeaderProps {
  activeScreen: ActiveScreen;
  pendingCount?: number;
  onNavigate: (screen: ActiveScreen) => void;
  onRequestResetDemo: () => void;
  onOpenLanding?: () => void;
}

export function NavigationHeader({
  activeScreen,
  pendingCount = 0,
  onNavigate,
  onRequestResetDemo,
  onOpenLanding,
}: NavigationHeaderProps) {
  const navItems: {
    id: ActiveScreen;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Dashboard', icon: LayoutDashboard },
    { id: 'records', label: 'Patient Records', mobileLabel: 'Records', icon: Users },
    {
      id: 'pending',
      label: 'Pending Approval',
      mobileLabel: 'Pending',
      icon: ClipboardCheck,
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    { id: 'activity', label: 'Activity Log', mobileLabel: 'Activity', icon: Clock },
  ];

  return (
    <header className="bg-surface/95 border-b border-line shadow-xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 text-left group shrink-0 focus-visible:outline-offset-2"
          aria-label="WardNote home - go to Dashboard"
        >
          <WardNoteLogo
            size="md"
            className="transition-transform duration-200 group-hover:scale-[1.03]"
          />
          <div>
            <span className="font-display text-lg font-bold tracking-tight text-ink block leading-tight">
              WardNote
            </span>
            <span className="hidden sm:block text-[11px] font-medium text-[#04546E] tracking-wide uppercase whitespace-nowrap">
              Ward-Round Notebook
            </span>
          </div>
        </button>

        {/* Desktop Navigation + Reset Demo */}
        <div className="hidden lg:flex items-center gap-2.5">
          <nav
            aria-label="Main navigation"
            className="flex items-center gap-1 bg-surface-subtle p-1 rounded-xl border border-line"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-all duration-150 ${
                    isActive
                      ? 'bg-surface text-teal-800 shadow-xs border border-line-strong/40'
                      : 'text-ink-secondary hover:text-ink hover:bg-surface/50'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-600' : 'text-ink-muted'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      aria-label={`${item.badge} pending`}
                      className="min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500 text-slate-950 text-[11px] font-bold inline-flex items-center justify-center tabular-nums"
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {onOpenLanding && (
            <button
              type="button"
              onClick={onOpenLanding}
              className="min-h-[40px] px-3 py-2 rounded-xl text-ink-secondary hover:text-[#04546E] hover:bg-[#EAF4F7]/70 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <span>Overview</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onRequestResetDemo}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-line bg-surface hover:bg-slate-50 text-ink-secondary hover:text-ink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span>Reset demo</span>
          </button>
        </div>

        {/* Mobile/Tablet controls */}
        <div className="lg:hidden flex items-center gap-1.5 shrink-0">
          {onOpenLanding && (
            <button
              type="button"
              onClick={onOpenLanding}
              aria-label="Return to WardNote overview"
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-ink-secondary hover:text-[#04546E] hover:bg-[#EAF4F7]/70 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors"
            >
              <span>Overview</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRequestResetDemo}
            aria-label="Reset demo"
            className="min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border border-line bg-surface hover:bg-slate-50 text-ink-secondary hover:text-ink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Reset</span>
            <span className="hidden sm:inline">Reset demo</span>
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Tabs */}
      <nav
        aria-label="Mobile main navigation"
        className="lg:hidden flex items-center justify-around border-t border-line bg-surface px-1.5 py-1.5 gap-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex-1 min-h-[44px] py-1 px-1.5 rounded-lg flex flex-col items-center justify-center text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-teal-700 bg-teal-50/80 font-bold'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-ink-muted'}`}
                  aria-hidden="true"
                />
                {item.badge !== undefined && (
                  <span
                    aria-label={`${item.badge} pending`}
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold inline-flex items-center justify-center tabular-nums"
                  >
                    {item.badge}
                  </span>
                )}
              </span>
              <span className="mt-0.5 leading-tight whitespace-nowrap">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
