import React from 'react';

/** Collapsible "more detail" block: the page keeps only the essential line, the rest opens on demand. */
export function More({ label = 'More', className = '', children }: { label?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <details className={`more ${className}`}>
      <summary>{label}</summary>
      <div className="more-body">{children}</div>
    </details>
  );
}
