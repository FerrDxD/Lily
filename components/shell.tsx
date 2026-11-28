/** Kerangka layar: kolom HP terpusat, papan kanvas, aman notch. */
export function Shell({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="flex min-h-dvh justify-center bg-canvas text-ink">
      <div className={`flex w-full max-w-[480px] flex-col bg-canvas pt-safe pb-safe ${className}`}>
        {children}
      </div>
    </div>
  );
}

/** Tombol pil utama. Ukuran sentuh minimum 44px dijaga pemanggil. */
export function PillButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
  'aria-label': ariaLabel,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-label font-medium text-accent-ink transition-opacity duration-150 active:opacity-85 disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

/** Tombol kartu sunyi: garis tepi, tanpa elevasi. */
export function GhostButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`flex h-11 min-h-11 items-center justify-center gap-2 rounded-card border border-hairline bg-surface px-4 text-label font-medium text-ink transition-colors duration-150 active:bg-overlay disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

/** Tombol ikon 44×44 sesuai batas target sentuh. */
export function IconButton({
  label,
  onClick,
  children,
  className = '',
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 active:bg-overlay ${className}`}
    >
      {children}
    </button>
  );
}