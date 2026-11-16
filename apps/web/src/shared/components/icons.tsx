import type { ReactNode } from 'react';

/*
 * Small line drawings for buttons and labels. Decoration, every one: the words beside them, or
 * the label of the control they are in, say what they mean. They take the size and colour of
 * the text they sit in.
 */

function Icon({ children, filled }: { children: ReactNode; filled?: boolean }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function IconCheck() {
  return (
    <Icon>
      <path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth="2.6" />
    </Icon>
  );
}

export function IconCopy() {
  return (
    <Icon>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M5.5 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5" />
    </Icon>
  );
}

export function IconShare() {
  return (
    <Icon>
      <path d="M12 15V3.5M7.5 7.5L12 3l4.5 4.5" />
      <path d="M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12" />
    </Icon>
  );
}

export function IconPlus() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" strokeWidth="2.4" />
    </Icon>
  );
}

export function IconArrowRight() {
  return (
    <Icon>
      <path d="M4.5 12h15M13.5 6l6 6-6 6" strokeWidth="2.3" />
    </Icon>
  );
}

export function IconArrowLeft() {
  return (
    <Icon>
      <path d="M19.5 12h-15M10.5 6l-6 6 6 6" strokeWidth="2.3" />
    </Icon>
  );
}

export function IconUsers() {
  return (
    <Icon>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 4.7a3.5 3.5 0 0 1 0 6.6M18.5 14.3A6.5 6.5 0 0 1 21.5 20" />
    </Icon>
  );
}

export function IconBot() {
  return (
    <Icon>
      <rect x="4" y="8" width="16" height="11" rx="3.5" />
      <path d="M12 8V4.5M9 13.5v1M15 13.5v1M2 13v2M22 13v2" />
      <circle cx="12" cy="3.5" r="1" fill="currentColor" />
    </Icon>
  );
}

export function IconBolt() {
  return (
    <Icon filled>
      <path d="M13.6 2.2L4.4 13.4a.8.8 0 0 0 .6 1.3h5.2l-1 7a.5.5 0 0 0 .9.4l9.4-11.4a.8.8 0 0 0-.6-1.3h-5.3l1-6.8a.5.5 0 0 0-1-.4z" />
    </Icon>
  );
}

export function IconCrown() {
  return (
    <Icon filled>
      <path d="M3.2 8.2a.6.6 0 0 1 1-.5l3.9 3.2 3.3-5.6a.7.7 0 0 1 1.2 0l3.3 5.6 3.9-3.2a.6.6 0 0 1 1 .5l-1.5 9.3a1.2 1.2 0 0 1-1.2 1H5.9a1.2 1.2 0 0 1-1.2-1z" />
    </Icon>
  );
}

export function IconLock() {
  return (
    <Icon>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </Icon>
  );
}

export function IconGlobe() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.6-4-9s1.4-6.5 4-9z" />
    </Icon>
  );
}

export function IconClose() {
  return (
    <Icon>
      <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" strokeWidth="2.3" />
    </Icon>
  );
}

export function IconEye() {
  return (
    <Icon>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </Icon>
  );
}
