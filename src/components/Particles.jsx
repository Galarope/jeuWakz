import { useEffect, useRef } from 'react';

// Dessinées en petits carrés, pour rester dans le style pixel.
export default function Particles({ settings, className }) {
  const ref = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = ref.current;
    const context = canvas.getContext('2d');
    const { color, count, size, speed, sway, twinkle } = settings;
    const random = () => ({
      x: Math.random(),
      y: Math.random(),
      phase: Math.random() * Math.PI * 2,
      scale: 0.5 + Math.random(),
    });
    const particles = Array.from({ length: count }, random);
    let previous = performance.now();

    let frame = requestAnimationFrame(function draw(now) {
      const elapsed = Math.min(0.1, (now - previous) / 1000);
      previous = now;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.clearRect(0, 0, width, height);

      for (const particle of particles) {
        particle.y += (speed * particle.scale * elapsed) / (height || 1);
        // Sortie d'un bord : la particule revient par l'autre.
        particle.y = (particle.y + 1) % 1;
        const x = particle.x * width + Math.sin(now / 1400 + particle.phase) * sway;
        const side = Math.max(1, Math.round(size * particle.scale));
        const alpha = twinkle ? 0.15 + 0.75 * Math.abs(Math.sin(now / 900 + particle.phase)) : 0.6;
        context.fillStyle = `rgb(${color} / ${alpha})`;
        context.fillRect(Math.round(x), Math.round(particle.y * height), side, side);
      }
      frame = requestAnimationFrame(draw);
    });
    return () => {
      cancelAnimationFrame(frame);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [settings]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
