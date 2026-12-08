import { useEffect, useRef } from 'react';

export type GalaxyShape =
  | 'grand-spiral'
  | 'barred-spiral'
  | 'ring'
  | 'sombrero'
  | 'interacting'
  | 'pinwheel';

interface SpaceStar {
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
  twinklePhase: number;
  twinkleSpeed: number;
  hasSpike: boolean;
}

interface GalaxyDot {
  x: number;
  y: number;
  r: number;
  color: string;
  alpha: number;
  isKnot?: boolean;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
}

// Realistic stellar spectral classes (O/B blue-white, A white, G warm cream, K/M gold-amber)
const SPECTRAL_STAR_COLORS = [
  '#F8FAFC',
  '#E0F2FE',
  '#BAE6FD',
  '#FEF3C7',
  '#FDE68A',
  '#DDD6FE',
  '#FDBA74',
];

function buildGalaxyParticles(shape: GalaxyShape): GalaxyDot[] {
  const dots: GalaxyDot[] = [];

  if (shape === 'grand-spiral') {
    // M51-style Grand Design 2-arm logarithmic spiral + luminous bulge + magenta H-II knots
    for (let i = 0; i < 620; i++) {
      const arm = i % 2;
      const t = Math.pow(Math.random(), 0.72);
      const radius = 0.06 + t * 0.94;
      const angle = arm * Math.PI + t * 4.8 + (Math.random() - 0.5) * (0.38 + t * 0.35);
      const scatter = (Math.random() - 0.5) * 0.11 * (0.4 + t);
      const x = Math.cos(angle) * radius + scatter;
      const y = Math.sin(angle) * radius + scatter * 0.7;
      const isKnot = Math.random() > 0.91 && t > 0.25;
      dots.push({
        x,
        y,
        r: isKnot ? 2.4 + Math.random() * 1.4 : 0.7 + Math.random() * 1.4,
        color: isKnot
          ? '#F472B6'
          : t < 0.26
            ? '#FEF3C7'
            : Math.random() > 0.45
              ? '#93C5FD'
              : '#E0E7FF',
        alpha: isKnot ? 0.85 : (1 - t * 0.52) * (0.35 + Math.random() * 0.55),
        isKnot,
      });
    }
    return dots;
  }

  if (shape === 'barred-spiral') {
    // NGC 1300 Barred Spiral: bright central stellar bar + two sweeping spiral arms from bar tips
    for (let i = 0; i < 200; i++) {
      const bx = (Math.random() - 0.5) * 0.68;
      const by = (Math.random() - 0.5) * 0.11 * (1 - Math.abs(bx) * 0.5);
      dots.push({
        x: bx,
        y: by,
        r: 0.8 + Math.random() * 1.4,
        color: Math.abs(bx) < 0.16 ? '#FEF9C3' : '#DDD6FE',
        alpha: 0.45 + Math.random() * 0.45,
      });
    }
    for (let i = 0; i < 440; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const t = Math.pow(Math.random(), 0.78);
      const startAngle = side === 1 ? 0 : Math.PI;
      const angle = startAngle + t * 2.85 + (Math.random() - 0.5) * 0.28;
      const r = 0.32 + t * 0.68;
      const x = Math.cos(angle) * r + (Math.random() - 0.5) * 0.06;
      const y = Math.sin(angle) * r + (Math.random() - 0.5) * 0.06;
      const isKnot = Math.random() > 0.9;
      dots.push({
        x,
        y,
        r: isKnot ? 2.3 : 0.7 + Math.random() * 1.3,
        color: isKnot ? '#38BDF8' : Math.random() > 0.4 ? '#C4B5FD' : '#7DD3FC',
        alpha: (1 - t * 0.45) * (0.38 + Math.random() * 0.52),
        isKnot,
      });
    }
    return dots;
  }

  if (shape === 'ring') {
    // Hoag's Object Ring Galaxy: golden spheroid core + dark gap + outer luminous blue-violet star ring
    for (let i = 0; i < 180; i++) {
      const r = Math.pow(Math.random(), 1.4) * 0.24;
      const a = Math.random() * Math.PI * 2;
      dots.push({
        x: Math.cos(a) * r,
        y: Math.sin(a) * r,
        r: 0.8 + Math.random() * 1.5,
        color: Math.random() > 0.3 ? '#FDE68A' : '#FEF9C3',
        alpha: (1 - r / 0.26) * 0.85,
      });
    }
    for (let i = 0; i < 460; i++) {
      const a = Math.random() * Math.PI * 2;
      const ringRadius = 0.68 + (Math.random() - 0.5) * 0.22;
      const isKnot = Math.random() > 0.89;
      dots.push({
        x: Math.cos(a) * ringRadius,
        y: Math.sin(a) * ringRadius,
        r: isKnot ? 2.4 : 0.75 + Math.random() * 1.35,
        color: isKnot ? '#F472B6' : Math.random() > 0.35 ? '#7DD3FC' : '#C9B5E0',
        alpha: 0.4 + Math.random() * 0.55,
        isKnot,
      });
    }
    return dots;
  }

  if (shape === 'sombrero') {
    // M104 Sombrero Galaxy: bright oval bulge halo + flat luminous disk + dark equatorial dust rim
    for (let i = 0; i < 260; i++) {
      const r = Math.pow(Math.random(), 1.3) * 0.46;
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * r * 1.25;
      const y = Math.sin(a) * r * 0.72;
      // Leave crisp dark dust lane strip near y ~ 0.06
      if (Math.abs(y - 0.04) < 0.032 && Math.abs(x) < 0.9) continue;
      dots.push({
        x,
        y,
        r: 0.8 + Math.random() * 1.5,
        color: r < 0.18 ? '#FEF9C3' : '#FDE68A',
        alpha: (1 - r / 0.5) * 0.75,
      });
    }
    for (let i = 0; i < 380; i++) {
      const x = (Math.random() - 0.5) * 1.95;
      const thickness = 0.13 * (1 - Math.abs(x) * 0.68);
      const y = (Math.random() - 0.5) * Math.max(0.02, thickness);
      if (Math.abs(y - 0.035) < 0.028) continue; // dust lane gap
      dots.push({
        x,
        y,
        r: 0.7 + Math.random() * 1.2,
        color: Math.abs(x) < 0.35 ? '#FEF3C7' : Math.random() > 0.5 ? '#BAE6FD' : '#E0E7FF',
        alpha: (1 - Math.abs(x)) * 0.72 + 0.15,
      });
    }
    return dots;
  }

  if (shape === 'interacting') {
    // Antennae / Whirlpool Twin Galaxies + luminous tidal star bridge
    const addCore = (cx: number, cy: number, scale: number, tint: string) => {
      for (let i = 0; i < 240; i++) {
        const arm = i % 2;
        const t = Math.pow(Math.random(), 0.75);
        const r = 0.04 + t * scale;
        const angle = arm * Math.PI + t * 3.8 + (Math.random() - 0.5) * 0.45;
        dots.push({
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r,
          r: 0.7 + Math.random() * 1.35,
          color: t < 0.25 ? '#FEF3C7' : tint,
          alpha: (1 - t * 0.5) * (0.4 + Math.random() * 0.5),
        });
      }
    };
    addCore(-0.34, -0.1, 0.52, '#7DD3FC');
    addCore(0.38, 0.14, 0.4, '#F472B6');
    // Tidal stream bridge connecting the two galaxies
    for (let i = 0; i < 160; i++) {
      const s = Math.random();
      const bx = -0.34 + s * 0.72;
      const by = -0.1 + s * 0.24 + Math.sin(s * Math.PI) * 0.18 + (Math.random() - 0.5) * 0.08;
      dots.push({
        x: bx,
        y: by,
        r: 0.75 + Math.random() * 1.2,
        color: Math.random() > 0.5 ? '#C9B5E0' : '#FDE68A',
        alpha: 0.35 + Math.random() * 0.45,
      });
    }
    return dots;
  }

  // 'pinwheel' — Multi-arm starburst M101 Pinwheel Galaxy for custom sections
  for (let i = 0; i < 620; i++) {
    const arm = i % 5;
    const t = Math.pow(Math.random(), 0.75);
    const r = 0.06 + t * 0.94;
    const angle = (arm * Math.PI * 2) / 5 + t * 3.4 + (Math.random() - 0.5) * 0.35;
    const isKnot = Math.random() > 0.88 && t > 0.2;
    dots.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
      r: isKnot ? 2.4 : 0.7 + Math.random() * 1.3,
      color: isKnot ? '#34D399' : t < 0.24 ? '#FEF3C7' : Math.random() > 0.5 ? '#A78BFA' : '#7DD3FC',
      alpha: (1 - t * 0.5) * (0.38 + Math.random() * 0.52),
      isKnot,
    });
  }
  return dots;
}

const GALAXY_CACHE: Record<GalaxyShape, GalaxyDot[]> = {
  'grand-spiral': buildGalaxyParticles('grand-spiral'),
  'barred-spiral': buildGalaxyParticles('barred-spiral'),
  ring: buildGalaxyParticles('ring'),
  sombrero: buildGalaxyParticles('sombrero'),
  interacting: buildGalaxyParticles('interacting'),
  pinwheel: buildGalaxyParticles('pinwheel'),
};

function drawSingleGalaxy(
  ctx: CanvasRenderingContext2D,
  shape: GalaxyShape,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  opacity: number,
) {
  if (opacity <= 0.02) return;
  const dots = GALAXY_CACHE[shape];

  ctx.save();
  ctx.translate(cx, cy);

  if (shape === 'sombrero') {
    ctx.rotate(-0.18 + Math.sin(rotation * 0.4) * 0.03);
    ctx.scale(1.18, 0.72);
  } else if (shape === 'ring') {
    ctx.rotate(rotation * 0.45);
    ctx.scale(1.08, 0.74);
  } else if (shape === 'interacting') {
    ctx.rotate(rotation * 0.55);
    ctx.scale(1.12, 0.82);
  } else {
    ctx.rotate(rotation);
    ctx.scale(1.14, 0.64);
  }

  // Deep luminous galactic core glow
  if (shape === 'interacting') {
    const g1 = ctx.createRadialGradient(-radius * 0.34, -radius * 0.1, 2, -radius * 0.34, -radius * 0.1, radius * 0.55);
    g1.addColorStop(0, `rgba(254, 249, 195, ${(0.58 * opacity).toFixed(2)})`);
    g1.addColorStop(0.35, `rgba(125, 211, 252, ${(0.22 * opacity).toFixed(2)})`);
    g1.addColorStop(1, 'rgba(5, 8, 26, 0)');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(-radius * 0.34, -radius * 0.1, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    const g2 = ctx.createRadialGradient(radius * 0.38, radius * 0.14, 2, radius * 0.38, radius * 0.14, radius * 0.45);
    g2.addColorStop(0, `rgba(254, 243, 199, ${(0.52 * opacity).toFixed(2)})`);
    g2.addColorStop(0.35, `rgba(244, 114, 182, ${(0.22 * opacity).toFixed(2)})`);
    g2.addColorStop(1, 'rgba(5, 8, 26, 0)');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(radius * 0.38, radius * 0.14, radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, radius * 0.95);
    coreGlow.addColorStop(0, `rgba(255, 251, 235, ${(0.72 * opacity).toFixed(2)})`);
    coreGlow.addColorStop(0.16, `rgba(253, 230, 138, ${(0.36 * opacity).toFixed(2)})`);
    coreGlow.addColorStop(
      0.44,
      shape === 'ring'
        ? `rgba(125, 211, 252, ${(0.16 * opacity).toFixed(2)})`
        : `rgba(167, 139, 250, ${(0.20 * opacity).toFixed(2)})`,
    );
    coreGlow.addColorStop(1, 'rgba(5, 8, 26, 0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const d of dots) {
    ctx.globalAlpha = d.alpha * opacity;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x * radius, d.y * radius, d.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark dust lane overlay for Sombrero galaxy
  if (shape === 'sombrero') {
    ctx.globalAlpha = 0.72 * opacity;
    ctx.fillStyle = '#040617';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.04, radius * 0.96, radius * 0.032, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

export function SpaceGalaxyCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Multi-depth realistic moving starfield
    const stars: SpaceStar[] = Array.from({ length: 280 }, (_, idx) => ({
      x: (Math.random() - 0.5) * width * 1.7,
      y: (Math.random() - 0.5) * height * 1.7,
      z: Math.random() * 1100 + 60,
      size: Math.random() * 1.7 + 0.45,
      color: SPECTRAL_STAR_COLORS[Math.floor(Math.random() * SPECTRAL_STAR_COLORS.length)],
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.015 + Math.random() * 0.035,
      hasSpike: idx % 22 === 0,
    }));

    let shootingStar: ShootingStar | null = null;
    let nextShootDelay = 160;
    let galaxyRotation = 0;
    let currentShape: GalaxyShape = 'grand-spiral';
    let prevShape: GalaxyShape = 'grand-spiral';
    let morphProgress = 1;
    let rafId = 0;

    const detectActiveGalaxyShape = (): GalaxyShape => {
      const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-galaxy-type]'));
      if (sections.length === 0) return 'grand-spiral';
      const focalY = window.scrollY + window.innerHeight * 0.42;
      let chosen = (sections[0].getAttribute('data-galaxy-type') as GalaxyShape) || 'grand-spiral';
      for (const el of sections) {
        const top = el.getBoundingClientRect().top + window.scrollY;
        if (focalY >= top) {
          chosen = (el.getAttribute('data-galaxy-type') as GalaxyShape) || 'grand-spiral';
        }
      }
      return chosen;
    };

    const drawFrame = (animate: boolean) => {
      ctx.clearRect(0, 0, width, height);

      const detected = detectActiveGalaxyShape();
      if (detected !== currentShape) {
        prevShape = currentShape;
        currentShape = detected;
        morphProgress = prefersReducedMotion ? 1 : 0;
      }
      if (morphProgress < 1) {
        morphProgress = Math.min(1, morphProgress + 0.035);
      }

      const cx = width * 0.5;
      const cy = height * 0.48;

      // Deep space ambient nebula clouds
      const nebulaA = ctx.createRadialGradient(
        width * 0.16,
        height * 0.24,
        12,
        width * 0.16,
        height * 0.24,
        Math.max(width, height) * 0.52,
      );
      nebulaA.addColorStop(0, 'rgba(88, 28, 135, 0.24)');
      nebulaA.addColorStop(0.5, 'rgba(30, 58, 138, 0.10)');
      nebulaA.addColorStop(1, 'rgba(4, 6, 23, 0)');
      ctx.fillStyle = nebulaA;
      ctx.fillRect(0, 0, width, height);

      const nebulaB = ctx.createRadialGradient(
        width * 0.84,
        height * 0.72,
        12,
        width * 0.84,
        height * 0.72,
        Math.max(width, height) * 0.46,
      );
      nebulaB.addColorStop(0, 'rgba(14, 116, 144, 0.20)');
      nebulaB.addColorStop(0.5, 'rgba(67, 56, 202, 0.09)');
      nebulaB.addColorStop(1, 'rgba(4, 6, 23, 0)');
      ctx.fillStyle = nebulaB;
      ctx.fillRect(0, 0, width, height);

      // Unique galaxy per section with smooth cross-fade on scroll
      const galaxyX = width * 0.76;
      const galaxyY = height * 0.29;
      const galaxyRadius = Math.min(width, height) * 0.28;

      if (morphProgress < 1 && prevShape !== currentShape) {
        drawSingleGalaxy(ctx, prevShape, galaxyX, galaxyY, galaxyRadius, galaxyRotation, 1 - morphProgress);
      }
      drawSingleGalaxy(ctx, currentShape, galaxyX, galaxyY, galaxyRadius, galaxyRotation, morphProgress);

      if (animate) {
        galaxyRotation += 0.0011;
      }

      // 3D drifting deep-space starfield with subtle diffraction spikes on brightest stars
      const focal = 430;
      for (const star of stars) {
        if (animate) {
          star.z -= 1.25;
          star.twinklePhase += star.twinkleSpeed;
          if (star.z <= 24) {
            star.x = (Math.random() - 0.5) * width * 1.7;
            star.y = (Math.random() - 0.5) * height * 1.7;
            star.z = 1120;
          }
        }

        const scale = focal / star.z;
        const sx = cx + star.x * scale;
        const sy = cy + star.y * scale;
        if (sx < -24 || sx > width + 24 || sy < -24 || sy > height + 24) continue;

        const depthAlpha = Math.min(1, Math.max(0.14, (1120 - star.z) / 920));
        const twinkle = 0.65 + 0.35 * Math.sin(star.twinklePhase);
        const radius = Math.max(0.45, star.size * scale * 0.8);

        ctx.globalAlpha = depthAlpha * twinkle;
        ctx.fillStyle = star.color;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();

        if (star.hasSpike && scale > 0.72) {
          const spikeLen = radius * 4.2;
          ctx.strokeStyle = star.color;
          ctx.lineWidth = 0.7;
          ctx.globalAlpha = depthAlpha * twinkle * 0.48;
          ctx.beginPath();
          ctx.moveTo(sx - spikeLen, sy);
          ctx.lineTo(sx + spikeLen, sy);
          ctx.moveTo(sx, sy - spikeLen);
          ctx.lineTo(sx, sy + spikeLen);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;

      // Occasional distant meteor / shooting star
      if (animate) {
        if (!shootingStar) {
          nextShootDelay -= 1;
          if (nextShootDelay <= 0) {
            shootingStar = {
              x: width * (0.15 + Math.random() * 0.65),
              y: height * (0.05 + Math.random() * 0.28),
              vx: 9.5 + Math.random() * 4,
              vy: 4 + Math.random() * 2.5,
              len: 90 + Math.random() * 45,
              life: 0,
              maxLife: 34,
            };
            nextShootDelay = 200 + Math.floor(Math.random() * 220);
          }
        } else {
          shootingStar.x += shootingStar.vx;
          shootingStar.y += shootingStar.vy;
          shootingStar.life += 1;

          const progress = shootingStar.life / shootingStar.maxLife;
          const alpha = Math.sin(progress * Math.PI);
          const tailX = shootingStar.x - shootingStar.vx * (shootingStar.len / 10);
          const tailY = shootingStar.y - shootingStar.vy * (shootingStar.len / 10);

          const grad = ctx.createLinearGradient(tailX, tailY, shootingStar.x, shootingStar.y);
          grad.addColorStop(0, 'rgba(255,255,255,0)');
          grad.addColorStop(1, `rgba(255,255,255,${alpha.toFixed(2)})`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(shootingStar.x, shootingStar.y);
          ctx.stroke();

          if (shootingStar.life >= shootingStar.maxLife) {
            shootingStar = null;
          }
        }
      }
    };

    if (prefersReducedMotion) {
      drawFrame(false);
    } else {
      const tick = () => {
        drawFrame(true);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
