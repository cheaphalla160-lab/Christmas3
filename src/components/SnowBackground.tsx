const FLAKES = [
  { left: '4%', size: 6, dur: 11, delay: -2, drift: '22px' },
  { left: '11%', size: 4, dur: 14, delay: -7, drift: '-18px' },
  { left: '18%', size: 7, dur: 12.5, delay: -4, drift: '26px' },
  { left: '26%', size: 5, dur: 15.5, delay: -9, drift: '-22px' },
  { left: '34%', size: 4, dur: 10.5, delay: -1, drift: '18px' },
  { left: '42%', size: 8, dur: 16, delay: -11, drift: '28px' },
  { left: '51%', size: 5, dur: 13, delay: -5, drift: '-16px' },
  { left: '58%', size: 6, dur: 11.5, delay: -8, drift: '20px' },
  { left: '66%', size: 4, dur: 14.5, delay: -3, drift: '-24px' },
  { left: '74%', size: 7, dur: 12, delay: -10, drift: '24px' },
  { left: '82%', size: 5, dur: 15, delay: -6, drift: '-19px' },
  { left: '89%', size: 6, dur: 10.8, delay: -2.5, drift: '15px' },
  { left: '95%', size: 4, dur: 13.8, delay: -8.5, drift: '-21px' },
  { left: '29%', size: 6, dur: 13.2, delay: -6.2, drift: '19px' },
  { left: '70%', size: 5, dur: 11.8, delay: -1.4, drift: '-14px' },
];

const STARS = [
  { top: '9%', left: '14%', delay: '0s' },
  { top: '14%', left: '31%', delay: '0.9s' },
  { top: '7%', left: '62%', delay: '1.7s' },
  { top: '16%', left: '82%', delay: '0.4s' },
  { top: '24%', left: '91%', delay: '2.1s' },
  { top: '22%', left: '6%', delay: '1.3s' },
];

export function SnowBackground() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Crisp daylight winter sky gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#BFE0F5] via-[#DCEEF9] to-[#F3F8FC]" />

      {/* Subtle warm morning sun glow */}
      <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-[540px] h-[220px] rounded-full bg-white/55 blur-3xl" />

      {/* Tiny soft sparkle stars */}
      {STARS.map((star, idx) => (
        <svg
          key={idx}
          viewBox="0 0 16 16"
          className="absolute w-3.5 h-3.5 text-white animate-twinkle-soft"
          style={{
            top: star.top,
            left: star.left,
            animationDelay: star.delay,
          }}
          fill="currentColor"
        >
          <path d="M8 0l1.8 6.2L16 8l-6.2 1.8L8 16l-1.8-6.2L0 8l6.2-1.8L8 0z" />
        </svg>
      ))}

      {/* Gentle falling snowflakes */}
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="snowflake-item absolute -top-4 rounded-full bg-white/90 shadow-[0_0_6px_rgba(255,255,255,0.9)]"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDuration: `${flake.dur}s`,
            animationDelay: `${flake.delay}s`,
            ['--drift-x' as string]: flake.drift,
          }}
        />
      ))}

      {/* Distant storybook snowy pine hills */}
      <svg
        viewBox="0 0 1440 210"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-36 sm:h-44"
      >
        <path
          d="M0,120 Q220,55 480,108 T980,82 T1440,100 L1440,210 L0,210 Z"
          fill="#D4E8F4"
        />
        {/* Soft distant pine silhouettes */}
        <g fill="#B3D3E2">
          <polygon points="82,118 98,66 114,118" />
          <polygon points="106,122 119,82 132,122" />
          <polygon points="210,96 223,58 236,96" />
          <polygon points="1220,94 1234,54 1248,94" />
          <polygon points="1315,108 1332,58 1349,108" />
          <polygon points="1348,112 1361,76 1374,112" />
        </g>
        <path
          d="M0,148 Q310,96 680,144 T1440,126 L1440,210 L0,210 Z"
          fill="#E8F2F8"
        />
        <path
          d="M0,168 Q410,132 820,170 T1440,156 L1440,210 L0,210 Z"
          fill="#FFFFFF"
        />
      </svg>
    </div>
  );
}
