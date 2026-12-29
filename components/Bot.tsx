/** The small steel companion robot that hops along the nav pill and tracks your cursor. */
export function Bot({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 44 42" aria-hidden="true">
      <defs>
        <linearGradient id="bot-steel" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#d8d5e6" />
          <stop offset="1" stopColor="#8d87a8" />
        </linearGradient>
      </defs>
      <g data-bot="body">
        <path d="M16 35h12l3.5 7h-19z" fill="#8d87a8" />
        <rect x="3.5" y="20" width="5" height="9" rx="2.5" fill="#8d87a8" />
        <rect x="35.5" y="20" width="5" height="9" rx="2.5" fill="#8d87a8" />
        <rect x="6.5" y="10" width="31" height="27" rx="11.5" fill="url(#bot-steel)" />
        {/* Middle-parted wavy hair matching Hanan's silhouette */}
        <g className="bot-hair">
          <path d="M8.5 16c-.5-5 3.5-9.5 10-9.5 1.8 0 3 .7 3.5 1.7.5-1 1.7-1.7 3.5-1.7 6.5 0 10.5 4.5 10 9.5-1.6-2.4-4.5-3.4-7.8-2.8-2.4.4-4.2 1.8-5.7 3.1-1.5-1.3-3.3-2.7-5.7-3.1-3.3-.6-6.2.4-7.8 2.8z" />
        </g>
        <rect x="10.5" y="18" width="23" height="13" rx="6.5" fill="#17102e" />
        <g data-bot="eyes" className="bot-eyes">
          <rect x="15" y="21" width="4.2" height="7" rx="2.1" />
          <rect x="24.8" y="21" width="4.2" height="7" rx="2.1" />
        </g>
      </g>
    </svg>
  );
}
