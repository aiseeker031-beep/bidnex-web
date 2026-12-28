import React from 'react';
import {
  ArrowLeft,
  Bot,
  Crown,
  Globe,
  LayoutGrid,
  Send,
  Shield,
  Users,
  Lock,
} from 'lucide-react';
import type { BidnexTab } from '../shared/catalog';

export const TAB_CONFIG: Array<{
  id: BidnexTab;
  label: string;
  subtitle: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', subtitle: 'Dashboard', Icon: LayoutGrid },
  { id: 'profiles', label: 'Profiles', subtitle: 'Profiles', Icon: Users },
  { id: 'browser', label: 'Browser', subtitle: 'Multi-Tab Browser', Icon: Globe },
  { id: 'automation', label: 'Automation', subtitle: 'Automation — Website Testing', Icon: Bot },
  { id: 'vpn', label: 'VPN', subtitle: 'VPN & Proxy Center', Icon: Lock },
  { id: 'privacy', label: 'Privacy', subtitle: 'Privacy & Fingerprint', Icon: Shield },
];

export function BidnexLogoBadge({ size = 38 }: { size?: number }) {
  const fontSize = Math.round(size * 0.56);
  const boltSize = Math.round(size * 0.36);

  return (
    <div
      className="relative flex shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-[#15F559]/85 bg-gradient-to-br from-[#0A2413] to-[#06120A]"
      style={{ width: size, height: size }}
      aria-label="Bidnex logo"
    >
      <span
        className="font-display font-extrabold leading-none text-[#15F559] pr-0.5 pb-0.5"
        style={{ fontSize }}
      >
        B
      </span>
      <svg
        width={boltSize}
        height={boltSize}
        viewBox="0 0 24 24"
        fill="#1AD6FF"
        className="absolute bottom-[3px] right-[3px]"
        aria-hidden="true"
      >
        <path d="M14.88 0L3.36 12.96h8.16L7.68 24l13.44-13.92h-8.16L14.88 0z" />
      </svg>
    </div>
  );
}

export function BidnexTopBar({
  subtitle,
  showBack = false,
  showMaxPlanBadge = false,
  onBackClick,
  onMaxPlanClick,
  onQuickActionClick,
}: {
  subtitle: string;
  showBack?: boolean;
  showMaxPlanBadge?: boolean;
  onBackClick?: () => void;
  onMaxPlanClick?: () => void;
  onQuickActionClick?: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-[#15F559]/25 bg-gradient-to-b from-[#07160C] to-[#040906]">
      <div className="mx-auto flex w-full max-w-[760px] items-center gap-2.5 px-3 py-2.5">
        {showBack && onBackClick && (
          <button
            type="button"
            onClick={onBackClick}
            aria-label="Navigate back"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F0FDF4] transition-colors hover:bg-[#102216]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}

        <BidnexLogoBadge size={38} />

        <div className="min-w-0 flex-1">
          <div className="font-display truncate text-[17px] font-extrabold leading-tight tracking-tight">
            <span className="text-[#F0FDF4]">BIDNEX </span>
            <span className="text-[#15F559]">V6.6</span>
          </div>
          <p className="truncate text-[11.5px] text-[#9BB8A5]">{subtitle}</p>
        </div>

        {showMaxPlanBadge && onMaxPlanClick && (
          <button
            type="button"
            onClick={onMaxPlanClick}
            className="flex items-center gap-1 rounded-full border border-[#15F559]/70 bg-[#0D2E18] px-2.5 py-1.5 font-mono-code text-[10px] font-bold text-[#15F559] transition-colors hover:bg-[#15F559]/20"
          >
            <Crown className="h-3.5 w-3.5 text-[#15F559]" />
            <span>MAX PLAN</span>
          </button>
        )}

        {onQuickActionClick && (
          <button
            type="button"
            onClick={onQuickActionClick}
            aria-label="Open Auto Engine"
            title="BIDNEX Auto Engine"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#15F559] transition-colors hover:bg-[#0D2E18]"
          >
            <Send className="h-5 w-5" />
          </button>
        )}
      </div>
    </header>
  );
}

export function GlowCard({
  highlighted = false,
  className = '',
  children,
}: {
  highlighted?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`w-full rounded-2xl p-3.5 ${
        highlighted
          ? 'glow-card-highlight border-[1.4px] border-[#19C951]'
          : 'border border-[#1C3C26] bg-[#0C1810]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  icon,
  trailing,
}: {
  title: string;
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex w-full items-center justify-between gap-2 py-1">
      <div className="flex min-w-0 items-center gap-2">
        <span className="h-[18px] w-[3.5px] shrink-0 rounded-full bg-[#15F559]" />
        {icon && <span className="text-[#15F559]">{icon}</span>}
        <h2 className="font-display truncate text-[13px] font-bold uppercase tracking-[0.06em] text-[#F0FDF4]">
          {title}
        </h2>
      </div>
      {trailing && <div className="shrink-0">{trailing}</div>}
    </div>
  );
}

export function NeonPrimaryButton({
  children,
  onClick,
  icon,
  disabled = false,
  className = '',
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`font-display inline-flex min-h-[46px] items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-[#15F559] px-2 sm:px-3.5 py-2.5 text-[11.5px] sm:text-[13px] font-extrabold tracking-wide text-[#031508] transition-all hover:bg-[#00FF55] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#0F8C38]/35 disabled:text-[#6B8574] ${className}`}
    >
      {icon}
      <span className="truncate">{children}</span>
    </button>
  );
}

export function NeonOutlinedButton({
  children,
  onClick,
  icon,
  disabled = false,
  variant = 'default',
  className = '',
  type = 'button',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
  variant?: 'default' | 'emerald' | 'danger' | 'amber';
  className?: string;
  type?: 'button' | 'submit';
}) {
  const variantClasses = {
    default: 'border-[#1C3C26] bg-[#0A160E] text-[#F0FDF4] hover:border-[#19C951] hover:bg-[#0D2E18]/60',
    emerald: 'border-[#15F559]/75 bg-[#0A160E] text-[#15F559] hover:bg-[#0D2E18]',
    danger: 'border-[#FF4D5E]/65 bg-[#1A0A0D] text-[#FF4D5E] hover:bg-[#2D1016]',
    amber: 'border-[#FFB81C]/65 bg-[#0A160E] text-[#FFB81C] hover:bg-[#2C2109]',
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`font-display inline-flex min-h-[46px] items-center justify-center gap-1 sm:gap-1.5 rounded-xl border px-2 sm:px-3 py-2.5 text-[11.5px] sm:text-[13px] font-semibold tracking-wide transition-all active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45 ${variantClasses} ${className}`}
    >
      {icon}
      <span className="truncate">{children}</span>
    </button>
  );
}

export function StatusPill({
  text,
  tone = 'green',
  showDot = false,
}: {
  text: string;
  tone?: 'green' | 'cyan' | 'red' | 'amber' | 'muted';
  showDot?: boolean;
}) {
  const toneStyles = {
    green: 'border-[#15F559]/65 bg-[#0D2E18] text-[#15F559]',
    cyan: 'border-[#1AD6FF]/65 bg-[#0B2732] text-[#1AD6FF]',
    red: 'border-[#FF4D5E]/65 bg-[#2D1016] text-[#FF4D5E]',
    amber: 'border-[#FFB81C]/65 bg-[#2C2109] text-[#FFB81C]',
    muted: 'border-[#1C3C26] bg-[#0B140E] text-[#9BB8A5]',
  }[tone];

  const dotColor = {
    green: 'bg-[#15F559]',
    cyan: 'bg-[#1AD6FF]',
    red: 'bg-[#FF4D5E]',
    amber: 'bg-[#FFB81C]',
    muted: 'bg-[#9BB8A5]',
  }[tone];

  return (
    <span
      className={`font-mono-code inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold leading-tight ${toneStyles}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      <span>{text}</span>
    </span>
  );
}

export function NeonSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
        checked
          ? 'border-[#15F559] bg-[#15F559]'
          : 'border-[#1C3C26] bg-[#142419]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full transition-transform ${
          checked
            ? 'translate-x-[22px] bg-[#031508]'
            : 'translate-x-[3px] bg-[#9BB8A5]'
        }`}
      />
    </button>
  );
}

export function NeonSliderRow({
  label,
  value,
  valueText,
  min,
  max,
  onChange,
  icon,
  id,
}: {
  label: string;
  value: number;
  valueText: string;
  min: number;
  max: number;
  onChange: (val: number) => void;
  icon?: React.ReactNode;
  id: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 py-1.5 sm:flex-nowrap">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {icon && <span className="shrink-0 text-[#15F559]">{icon}</span>}
        <label htmlFor={id} className="text-[13px] text-[#F0FDF4] leading-snug">
          {label}
        </label>
      </div>
      <span className="font-mono-code shrink-0 rounded-[10px] border border-[#15F559]/65 bg-[#0D2E18] px-2.5 py-1 text-[12px] font-bold text-[#15F559]">
        {valueText}
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="bidnex-slider w-full sm:w-40"
      />
    </div>
  );
}

export function BidnexBottomNavBar({
  currentTab,
  onSelectTab,
}: {
  currentTab: BidnexTab;
  onSelectTab: (tab: BidnexTab) => void;
}) {
  return (
    <nav
      aria-label="Primary navigation"
      className="sticky bottom-0 z-30 w-full border-t border-[#1C3C26]/80 bg-[#08110B]"
    >
      <div className="mx-auto grid w-full max-w-[760px] grid-cols-6 gap-0.5 px-1.5 py-1.5">
        {TAB_CONFIG.map(({ id, label, Icon }) => {
          const selected = currentTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={selected ? 'page' : undefined}
              className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 transition-colors hover:bg-[#0D2E18]/40"
            >
              <span
                className={`flex items-center justify-center rounded-[14px] px-2.5 py-1 transition-colors ${
                  selected
                    ? 'border border-[#15F559]/45 bg-[#0D2E18] text-[#15F559]'
                    : 'text-[#9BB8A5]'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
              </span>
              <span
                className={`font-mono-code max-w-full truncate text-[9.5px] ${
                  selected ? 'font-bold text-[#15F559]' : 'font-medium text-[#9BB8A5]'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
