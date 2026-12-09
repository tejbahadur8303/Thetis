import { cn } from '@/utils/format';

export function ThetisLogo({
  className,
  showText = true,
  size = 28,
}: {
  className?: string;
  showText?: boolean;
  size?: number;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" className="fill-brand-700 dark:fill-brand-600" />
        {/* Abstract directional compass / north-star vector representing navigation & career progress */}
        <path
          d="M16 5.5L19.4 13.4L26.5 16L19.4 18.6L16 26.5L12.6 18.6L5.5 16L12.6 13.4L16 5.5Z"
          fill="white"
          fillOpacity="0.95"
        />
        <circle cx="16" cy="16" r="2.2" className="fill-brand-700 dark:fill-brand-600" />
      </svg>
      {showText && (
        <span className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
          Thetis
        </span>
      )}
    </span>
  );
}
