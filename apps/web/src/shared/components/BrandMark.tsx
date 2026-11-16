/** The platform's mark: a die caught mid-roll. Decoration; the name is written beside it. */
export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <g transform="rotate(-10 16 16)">
        <rect className="brand-mark-die" x="3.5" y="3.5" width="25" height="25" rx="7.5" />
        <circle className="brand-mark-pip" cx="10.5" cy="10.5" r="2.1" />
        <circle className="brand-mark-pip" cx="21.5" cy="10.5" r="2.1" />
        <circle className="brand-mark-pip spark" cx="16" cy="16" r="2.4" />
        <circle className="brand-mark-pip" cx="10.5" cy="21.5" r="2.1" />
        <circle className="brand-mark-pip" cx="21.5" cy="21.5" r="2.1" />
      </g>
    </svg>
  );
}
