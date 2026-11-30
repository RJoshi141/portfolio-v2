// Pip's face, flat: for the chat header, the contact page and the no-WebGL fallback.
import { useId } from "react";

export const BotFace = ({ className = "w-7 h-7" }) => {
  const id = useId(); // unique gradient ids, so two faces on one page don't share them
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}a`} x1="12" y1="1" x2="12" y2="22" gradientUnits="userSpaceOnUse"><stop stopColor="#C65989" /><stop offset="1" stopColor="#B8427C" /></linearGradient>
        <linearGradient id={`${id}b`} x1="12" y1="3" x2="12" y2="19" gradientUnits="userSpaceOnUse"><stop stopColor="#FFF2F8" /><stop offset="1" stopColor="#E784B0" /></linearGradient>
      </defs>
      <path d="M4 2v6M20 2v6" stroke={`url(#${id}a)`} strokeWidth="2" strokeLinecap="round" />
      <rect x="1" y="4" width="22" height="16" rx="8" fill={`url(#${id}b)`} />
      <rect x="4" y="7" width="16" height="10" rx="5" fill="#3a1230" />
      <rect x="7.6" y="9.6" width="2.2" height="3.6" rx="1.1" fill="#FFE6F2" />
      <rect x="14.2" y="9.6" width="2.2" height="3.6" rx="1.1" fill="#FFE6F2" />
    </svg>
  );
};
