import type { ReactNode } from 'react';

/** Line icons drawn in the text's colour. Decoration: every button also has a name. */
function Icon({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <svg
      className={className ? `dock-icon ${className}` : 'dock-icon'}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function MicIcon({ off = false }: { off?: boolean }) {
  return (
    <Icon>
      <rect className="dock-icon-fill" x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
      {off && <path className="dock-icon-slash" d="M4 4l16 16" />}
    </Icon>
  );
}

export function LeaveCallIcon() {
  return (
    <Icon>
      <path d="M3.5 14.5c4.7-4.2 12.3-4.2 17 0l-2.2 2.6-3.3-1.4v-2.4a10 10 0 0 0-6 0v2.4l-3.3 1.4z" />
    </Icon>
  );
}

export function PlayIcon() {
  return (
    <Icon>
      <path className="dock-icon-fill" d="M8 5.5v13l10.5-6.5z" />
    </Icon>
  );
}

export function PauseIcon() {
  return (
    <Icon>
      <rect className="dock-icon-fill" x="6.5" y="5" width="4" height="14" rx="1" />
      <rect className="dock-icon-fill" x="13.5" y="5" width="4" height="14" rx="1" />
    </Icon>
  );
}

export function SkipIcon() {
  return (
    <Icon>
      <path className="dock-icon-fill" d="M5.5 5.5v13l9-6.5z" />
      <path d="M18 5.5v13" />
    </Icon>
  );
}

export function HeadphonesIcon({ off = false }: { off?: boolean }) {
  return (
    <Icon>
      <path d="M4 16v-4a8 8 0 0 1 16 0v4" />
      <path d="M4 16a2 2 0 0 1 2-2h1.5v6H6a2 2 0 0 1-2-2zM20 16a2 2 0 0 0-2-2h-1.5v6H18a2 2 0 0 0 2-2z" />
      {off && <path className="dock-icon-slash" d="M4 4l16 16" />}
    </Icon>
  );
}

export function SpeakerIcon({ level }: { level: number }) {
  return (
    <Icon>
      <path className="dock-icon-fill" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      {level === 0 ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.5 9a4 4 0 0 1 0 6" />
          {level > 50 && <path d="M18.5 6.5a7.5 7.5 0 0 1 0 11" />}
        </>
      )}
    </Icon>
  );
}

export function ChevronIcon({ up }: { up: boolean }) {
  return (
    <Icon className={up ? 'dock-chevron up' : 'dock-chevron'}>
      <path d="M6 9.5l6 6 6-6" />
    </Icon>
  );
}

export function TrashIcon() {
  return (
    <Icon>
      <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />
    </Icon>
  );
}

export function NoteIcon() {
  return (
    <Icon>
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </Icon>
  );
}

export function PlusIcon() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function GripIcon() {
  return (
    <Icon>
      <path
        className="dock-icon-dots"
        d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"
      />
    </Icon>
  );
}

export function ReplayIcon() {
  return (
    <Icon>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4h4" />
    </Icon>
  );
}
