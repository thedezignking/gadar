export function Sunroom() {
  return (
    <div className="relative isolate overflow-hidden rounded-panel bg-[#ffebd1] px-6 py-8 sm:px-10 sm:py-11">
      <h1 className="text-display text-plum">Sunroom</h1>
      <p className="mt-2 max-w-[55%] text-sm font-medium text-plum sm:text-base">
        Gadar’s foundations and components
      </p>
      <svg
        aria-hidden="true"
        className="absolute -right-12 bottom-0 -z-10 h-24 w-auto sm:right-0 sm:h-full"
        viewBox="0 0 480 190"
      >
        <g transform="translate(282 166)" fill="var(--apricot)">
          {Array.from({ length: 16 }, (_, i) => (
            <rect
              key={i}
              x="-12"
              y="-159"
              width="24"
              height="65"
              rx="12"
              transform={`rotate(${i * 12 - 90})`}
            />
          ))}
          <circle r="80" fill="var(--primary)" />
        </g>
        <path fill="var(--plum)" d="M0 190Q95 84 230 150T480 172V190Z" />
        <path fill="var(--apricot)" d="M153 190C260 184 370 52 480 88V190Z" />
        <path fill="var(--primary)" d="M318 190Q395 130 480 141V190Z" />
      </svg>
    </div>
  );
}
