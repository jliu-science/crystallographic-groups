import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface NoticesModalProps {
  open: boolean;
  onClose: () => void;
}

const MODAL_CSS = `
.nm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2600;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(12px, 3vw, 24px);
  background: rgba(10, 18, 28, 0.52);
  backdrop-filter: blur(3px);
  -webkit-backdrop-filter: blur(3px);
  animation: nm-fade 0.14s ease-out;
}
@keyframes nm-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
.nm-dialog {
  width: min(550px, 100%);
  max-height: min(84vh, 680px);
  display: flex;
  flex-direction: column;
  background: var(--st-band, #ffffff);
  color: var(--st-ink, #17283b);
  border: 1px solid var(--st-line-strong, #b7c6d0);
  border-radius: 12px;
  box-shadow: 0 22px 56px rgba(8, 16, 28, 0.32), 0 2px 8px rgba(8, 16, 28, 0.10);
  font-family: var(--sans, Inter, system-ui, -apple-system, sans-serif);
  overflow: hidden;
}
.nm-dialog * {
  box-sizing: border-box;
}
.nm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 22px 13px;
  border-bottom: 1px solid var(--st-line, #dce3e7);
}
.nm-title {
  margin: 0;
  font-size: 17px;
  font-weight: 650;
  line-height: 1.25;
  letter-spacing: -0.01em;
  color: var(--st-ink, #17283b);
}
.nm-close {
  flex: none;
  width: 28px;
  height: 28px;
  display: inline-grid;
  place-items: center;
  border-radius: 7px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--st-muted, #526477);
  font-size: 19px;
  line-height: 1;
  cursor: pointer;
  transition: background 0.14s, color 0.14s;
}
.nm-close:hover,
.nm-close:focus-visible {
  background: var(--st-paper-2, #eaf0f3);
  color: var(--st-ink, #17283b);
  outline: none;
}
.nm-body {
  overflow-y: auto;
  padding: 16px 22px 20px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--st-ink-2, #354b60);
  display: grid;
  gap: 12px;
}
.nm-row {
  margin: 0;
}
.nm-row strong {
  color: var(--st-ink, #17283b);
  font-weight: 600;
}
.nm-link {
  color: var(--st-accent, #08796e);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
}
.nm-link:hover {
  opacity: 0.82;
}
.nm-code {
  font-family: var(--mono, 'IBM Plex Mono', ui-monospace, monospace);
  font-size: 11.5px;
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--st-paper-2, #eaf0f3);
  color: var(--st-ink, #17283b);
}
@media (max-width: 640px) {
  .nm-head { padding: 13px 16px 11px; }
  .nm-body { padding: 14px 16px 18px; font-size: 12.5px; }
}
`;

export function NoticesModal({ open, onClose }: NoticesModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = requestAnimationFrame(() => closeBtnRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <>
      <style>{MODAL_CSS}</style>
      <div
        className="nm-backdrop"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="nm-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="notices-title"
        >
          <header className="nm-head">
            <h2 className="nm-title" id="notices-title">Notices</h2>
            <button
              ref={closeBtnRef}
              type="button"
              className="nm-close"
              aria-label="Close notices"
              onClick={onClose}
            >
              ×
            </button>
          </header>

          <div className="nm-body">
            <p className="nm-row">
              <strong>Scope &amp; teaching model.</strong> Independently developed offline educational tool. All symmetry graphics and explanations are original (no <i>International Tables</i> or CCDC/CSD tables or figures reproduced). Diffraction and anomalous-dispersion intensities (<code className="nm-code">Strong f″</code> / <code className="nm-code">Weak f″</code>) use an uncalibrated synthetic model for teaching, not structure refinement.
            </p>

            <p className="nm-row">
              <strong>Project licences.</strong> Code © 2026 J. Liu (
              <a
                className="nm-link"
                href="https://github.com/jliu-science/crystallographic-groups/blob/main/LICENSE"
                target="_blank"
                rel="noopener noreferrer"
              >
                MIT
              </a>
              ); original texts and diagrams (
              <a
                className="nm-link"
                href="https://github.com/jliu-science/crystallographic-groups/blob/main/CONTENT-LICENSE.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                CC BY 4.0
              </a>
              ). Data and quotation record:{' '}
              <a
                className="nm-link"
                href="https://github.com/jliu-science/crystallographic-groups/blob/main/PROVENANCE.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                PROVENANCE.md
              </a>
              .
            </p>

            <p className="nm-row">
              <strong>Third-party data &amp; software.</strong> Space-group Hall symbols (230 groups) from Spglib <code className="nm-code">database/spg.csv</code> (commit <code className="nm-code">036dd9b</code>, <code className="nm-code">BSD-3-Clause</code>). Seven short definitions quoted from the{' '}
              <a
                className="nm-link"
                href="https://dictionary.iucr.org/Online_Dictionary_of_Crystallography:About"
                target="_blank"
                rel="noopener noreferrer"
              >
                IUCr Online Dictionary of Crystallography
              </a>{' '}
              (
              <a
                className="nm-link"
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noopener noreferrer"
              >
                CC BY 4.0
              </a>
              , edits marked in brackets). Bundled runtime &amp; fonts: <code className="nm-code">three.js 0.173.0</code> (MIT), <code className="nm-code">React 19.3.1</code> (MIT), and <code className="nm-code">Inter</code>, <code className="nm-code">Newsreader</code>, <code className="nm-code">IBM Plex Mono</code> (SIL OFL 1.1) — full notices in{' '}
              <a
                className="nm-link"
                href="https://github.com/jliu-science/crystallographic-groups/blob/main/THIRD-PARTY-NOTICES.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                THIRD-PARTY-NOTICES.md
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
