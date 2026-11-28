/** Bar atas 56px, menempel, dengan judul dan slot kanan.
 *  `onBack` menampilkan tombol kembali (halaman turunan), `right`
 *  dipakai untuk aksi seperti "segarkan" atau status. */
export function TopBar({
  title,
  backHref,
  right,
}: {
  title: string;
  backHref?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 w-full items-center justify-between gap-2 border-b border-hairline bg-canvas px-4">
      <div className="flex min-w-0 items-center gap-1">
        {backHref ? (
          <a
            href={backHref}
            aria-label="kembali"
            className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-ink-muted active:bg-overlay"
          >
            <BackGlyph />
          </a>
        ) : null}
        <h1 className="truncate text-title font-semibold tracking-tight text-ink">
          {title}
        </h1>
      </div>
      {right ? <div className="flex shrink-0 items-center gap-1">{right}</div> : null}
    </header>
  );
}

function BackGlyph() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M19 12H5m0 0 6-6m-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}