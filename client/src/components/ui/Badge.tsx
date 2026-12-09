import React from 'react';
import { cn } from '@/utils/format';

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border border-transparent px-2 py-0.5 text-xs font-medium',
        className
      )}
    >
      {children}
    </span>
  );
}
