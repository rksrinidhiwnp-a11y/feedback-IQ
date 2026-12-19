import React from 'react';
import { Sentiment, Severity } from '../../models/feedback';
import { AlertCircle, CheckCircle2, MinusCircle, ShieldAlert } from 'lucide-react';

export function sentimentTextColor(sentiment: Sentiment): string {
  if (sentiment === 'positive') return 'text-[#1D7E57]';
  if (sentiment === 'negative') return 'text-[#B83B54]';
  return 'text-[#6B54B8]';
}

export function sentimentBgColor(sentiment: Sentiment): string {
  if (sentiment === 'positive') return 'bg-[#E9F7F0]';
  if (sentiment === 'negative') return 'bg-[#FCEEEF]';
  return 'bg-[#F2EEFC]';
}

export function sentimentLabel(sentiment: Sentiment): string {
  if (sentiment === 'positive') return 'Positive';
  if (sentiment === 'negative') return 'Negative';
  return 'Neutral';
}

export function severityLabel(severity: Severity): string {
  if (severity === 'critical') return 'Critical';
  if (severity === 'high') return 'High';
  if (severity === 'medium') return 'Medium';
  return 'Low';
}

export function severityTextColor(severity: Severity): string {
  if (severity === 'critical') return 'text-[#B83B54]';
  if (severity === 'high') return 'text-[#B86A14]';
  if (severity === 'medium') return 'text-[#6B54B8]';
  return 'text-slate-600';
}

export const SentimentLabelInline: React.FC<{ sentiment: Sentiment; showIcon?: boolean }> = ({
  sentiment,
  showIcon = true,
}) => {
  const Icon =
    sentiment === 'positive' ? CheckCircle2 : sentiment === 'negative' ? AlertCircle : MinusCircle;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${sentimentTextColor(
        sentiment,
      )}`}
    >
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      {sentimentLabel(sentiment)}
    </span>
  );
};

export const SeverityLabelInline: React.FC<{ severity: Severity }> = ({ severity }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${severityTextColor(
        severity,
      )}`}
    >
      {(severity === 'critical' || severity === 'high') && (
        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
      )}
      {severityLabel(severity)} severity
    </span>
  );
};

export const EmptyStatePanel: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionLabel, onAction }) => (
  <div className="fq-card px-6 py-12 text-center flex flex-col items-center justify-center max-w-xl mx-auto">
    <div className="w-11 h-11 rounded-xl bg-[#EBF3FD] text-[#3B82D6] flex items-center justify-center mb-4">
      {icon}
    </div>
    <h3 className="text-base font-semibold text-slate-900 mb-1.5">{title}</h3>
    <p className="text-sm text-slate-600 leading-relaxed mb-5 max-w-md">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="px-4 py-2 rounded-lg bg-[#3B82D6] text-white text-sm font-medium hover:bg-[#3171BE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ErrorNotice: React.FC<{
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}> = ({ message, onRetry, onDismiss }) => (
  <div
    role="alert"
    className="rounded-xl bg-[#FCEEEF] border border-[#F5CBD4] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-[#8F2A3E]"
  >
    <div className="flex items-start gap-2.5 min-w-0">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#CE4B63]" />
      <p className="leading-snug">{message}</p>
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-white text-[#8F2A3E] border border-[#EAC0C9] text-xs font-medium hover:bg-[#FDF6F7] transition-colors whitespace-nowrap cursor-pointer"
        >
          Retry
        </button>
      )}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="px-2.5 py-1.5 text-xs font-medium text-[#8F2A3E] hover:underline whitespace-nowrap cursor-pointer"
        >
          Dismiss
        </button>
      )}
    </div>
  </div>
);

export const SuccessNotice: React.FC<{ message: string; onDismiss?: () => void }> = ({
  message,
  onDismiss,
}) => (
  <div
    role="status"
    className="rounded-xl bg-[#E9F7F0] border border-[#BFE6D2] px-4 py-3 flex items-center justify-between gap-3 text-sm text-[#176143]"
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#269B6C]" />
      <p className="leading-snug">{message}</p>
    </div>
    {onDismiss && (
      <button
        type="button"
        onClick={onDismiss}
        className="text-xs font-medium text-[#176143] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
      >
        Dismiss
      </button>
    )}
  </div>
);
