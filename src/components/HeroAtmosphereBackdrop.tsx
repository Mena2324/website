interface HeroAtmosphereBackdropProps {
  isNight: boolean;
}

function CloudShape({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M52 104C26 104 8 88 8 68C8 50 22 36 42 35C49 16 70 4 94 4C116 4 136 14 146 30C154 25 164 22 175 22C202 22 223 41 225 65C247 67 264 82 264 100C264 102 263 104 261 104H52Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function HeroAtmosphereBackdrop({ isNight }: HeroAtmosphereBackdropProps) {
  if (isNight) {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Soft glowing cosmic lights & starlight halos surrounding the hero photo */}
        <div
          className="hero-night-aura absolute -top-24 -left-20 w-[440px] h-[440px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(125, 211, 252, 0.24) 0%, rgba(99, 102, 241, 0.14) 45%, transparent 74%)',
          }}
        />
        <div
          className="hero-night-aura absolute -bottom-24 -right-16 w-[480px] h-[480px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(167, 139, 250, 0.26) 0%, rgba(253, 230, 138, 0.12) 48%, transparent 74%)',
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[280px] rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(ellipse, rgba(56, 189, 248, 0.12) 0%, rgba(168, 85, 247, 0.08) 55%, transparent 78%)',
          }}
        />
        {/* Crisp twinkling starlight points around the surround */}
        <span className="absolute top-[16%] left-[12%] w-2 h-2 rounded-full bg-[#FDE68A] shadow-[0_0_14px_4px_rgba(253,230,138,0.75)]" />
        <span className="absolute top-[28%] left-[24%] w-1.5 h-1.5 rounded-full bg-[#7DD3FC] shadow-[0_0_12px_3px_rgba(125,211,252,0.8)]" />
        <span className="absolute top-[58%] left-[9%] w-1.5 h-1.5 rounded-full bg-[#DDD6FE] shadow-[0_0_12px_3px_rgba(221,214,254,0.8)]" />
        <span className="absolute top-[22%] right-[16%] w-2 h-2 rounded-full bg-[#E0F2FE] shadow-[0_0_14px_4px_rgba(224,242,254,0.8)]" />
        <span className="absolute top-[64%] right-[10%] w-1.5 h-1.5 rounded-full bg-[#FDE68A] shadow-[0_0_12px_3px_rgba(253,230,138,0.75)]" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #CFE8FF 0%, #E7F3FF 52%, #FCF9EC 100%)',
      }}
    >
      {/* Sunlit ambient halo */}
      <div
        className="absolute -top-20 left-1/4 w-[420px] h-[420px] rounded-full blur-3xl opacity-80"
        style={{
          background: 'radial-gradient(circle, rgba(255, 252, 232, 0.92) 0%, rgba(255, 255, 255, 0) 70%)',
        }}
      />

      {/* Drifting fluffy clouds surrounding the photo */}
      <CloudShape className="hero-cloud-drift absolute top-4 -left-10 w-64 sm:w-80 text-white/85 drop-shadow-[0_12px_24px_rgba(0,90,156,0.08)]" />
      <CloudShape className="hero-cloud-drift-reverse absolute top-14 left-[22%] w-52 sm:w-64 text-white/70" />
      <CloudShape className="hero-cloud-drift absolute top-6 right-[14%] w-60 sm:w-72 text-white/85 drop-shadow-[0_12px_24px_rgba(0,90,156,0.08)]" />
      <CloudShape className="hero-cloud-drift-reverse absolute bottom-12 left-[6%] w-72 sm:w-96 text-white/75" />
      <CloudShape className="hero-cloud-drift absolute bottom-8 -right-8 w-64 sm:w-80 text-white/85" />
    </div>
  );
}
