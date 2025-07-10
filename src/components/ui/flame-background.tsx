
import React, { useEffect, useRef } from 'react';

interface FlameBackgroundProps {
  height?: number;
  opacity?: number;
  particleCount?: number;
}

const FlameBackground: React.FC<FlameBackgroundProps> = ({ 
  height = 600, 
  opacity = 0.15, 
  particleCount = 40 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const setCanvasSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = height;
    };

    setCanvasSize();

    interface Particle {
      x: number;
      y: number;
      size: number;
      speed: number;
      color: string;
      opacity: number;
      life: number;
      maxLife: number;
    }

    const particles: Particle[] = [];

    // Theme-matching flame colors with very low opacity
    const flameColors = [
      `rgba(147, 51, 234, ${opacity * 0.8})`, // Purple (matching brand primary)
      `rgba(99, 102, 241, ${opacity * 0.9})`, // Blue (matching brand secondary)
      `rgba(139, 92, 246, ${opacity * 0.7})`, // Violet
      `rgba(168, 85, 247, ${opacity * 0.6})`, // Purple variant
    ];

    const createParticle = (): Particle => {
      return {
        x: Math.random() * canvas.width,
        y: canvas.height + 10,
        size: Math.random() * 8 + 3,
        speed: Math.random() * 1.2 + 0.8,
        color: flameColors[Math.floor(Math.random() * flameColors.length)],
        opacity: Math.random() * 0.6 + 0.2,
        life: 0,
        maxLife: Math.random() * 120 + 80,
      };
    };

    // Initialize particles
    for (let i = 0; i < particleCount; i++) {
      particles.push(createParticle());
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      particles.forEach((particle, index) => {
        // Move particle upward with slight horizontal drift
        particle.y -= particle.speed;
        particle.x += (Math.random() - 0.5) * 0.5;
        particle.life++;

        // Fade out as particle ages
        const lifeRatio = particle.life / particle.maxLife;
        const currentOpacity = particle.opacity * (1 - lifeRatio);

        // Reset particle if it's too old or off screen
        if (particle.life >= particle.maxLife || particle.y < -20) {
          particles[index] = createParticle();
          return;
        }

        // Draw flame-like particle with gradient
        const gradient = ctx.createRadialGradient(
          particle.x, particle.y, 0,
          particle.x, particle.y, particle.size
        );
        
        gradient.addColorStop(0, particle.color.replace(/[\d\.]+\)$/g, `${currentOpacity})`));
        gradient.addColorStop(0.7, particle.color.replace(/[\d\.]+\)$/g, `${currentOpacity * 0.5})`));
        gradient.addColorStop(1, particle.color.replace(/[\d\.]+\)$/g, '0)'));

        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Add flickering effect
        if (Math.random() < 0.1) {
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 1.5, 0, Math.PI * 2);
          ctx.fillStyle = particle.color.replace(/[\d\.]+\)$/g, `${currentOpacity * 0.3})`);
          ctx.fill();
        }
      });

      requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      setCanvasSize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [height, opacity, particleCount]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full pointer-events-none"
      style={{ 
        zIndex: 0,
        mixBlendMode: 'multiply' // Blend with background
      }}
    />
  );
};

export default FlameBackground;
