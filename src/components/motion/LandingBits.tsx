"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export interface BlurSegment {
  text: string;
  className?: string;
}

/**
 * Pieza 1 (React Bits style): BlurText palabra por palabra con enfoque editorial bien perceptible.
 * Respeta prefers-reduced-motion y conserva spans con subrayado o luz.
 */
export function BlurText({
  segments,
  delay = 0.1,
  step = 0.085,
  className = "",
}: {
  segments: BlurSegment[];
  delay?: number;
  step?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return (
      <span className={className}>
        {segments.map((seg, idx) => (
          <span key={idx} className={seg.className}>
            {seg.text}
          </span>
        ))}
      </span>
    );
  }

  let wordIndex = 0;

  return (
    <span className={className}>
      {segments.map((seg, segIdx) => {
        const words = seg.text.split(/(\s+)/);
        return (
          <span key={segIdx} className={seg.className}>
            {words.map((token, tIdx) => {
              if (/^\s+$/.test(token)) {
                return <React.Fragment key={tIdx}>{token}</React.Fragment>;
              }
              const currentIdx = wordIndex++;
              return (
                <motion.span
                  key={tIdx}
                  className="inline-block will-change-transform"
                  initial={{ opacity: 0, y: 20, filter: "blur(12px)", scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)", scale: 1 }}
                  transition={{
                    duration: 0.82,
                    delay: delay + currentIdx * step,
                    ease: EDITORIAL_EASE,
                  }}
                >
                  {token}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

/**
 * Pieza 2 (React Bits style): ShinyText visible para badges editoriales.
 */
export function ShinyText({
  children,
  variant = "bordo",
  className = "",
}: {
  children: React.ReactNode;
  variant?: "bordo" | "gold-on-dark";
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={className}>{children}</span>;
  }

  return (
    <span
      className={`shiny-text-bits ${
        variant === "gold-on-dark"
          ? "shiny-text-bits-dark"
          : "shiny-text-bits-bordo"
      } ${className}`}
    >
      {children}
    </span>
  );
}

/**
 * Pieza 3 (React Bits style): CountUp con arranque perceptible tras el Hero.
 */
export function CountUp({
  to,
  from = 0,
  prefix = "",
  suffix = "",
  duration = 1.4,
  delay = 0.35,
  className = "",
}: {
  to: number;
  from?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const [value, setValue] = useState<number>(reduced ? to : from);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (reduced) {
      setValue(to);
      return;
    }
    if (!isInView || hasAnimated.current) return;
    hasAnimated.current = true;
    setValue(from);
    const controls = animate(from, to, {
      duration,
      delay,
      ease: EDITORIAL_EASE,
      onUpdate: (latest) => {
        setValue(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [from, to, duration, delay, isInView, reduced]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

/**
 * Pieza 4 (React Bits style): SpotlightCard visible para PC (puntero) y móvil (toque/foco).
 */
export function SpotlightCard({
  children,
  spotlightColor = "rgba(200, 155, 84, 0.28)",
  className = "",
}: {
  children: React.ReactNode;
  spotlightColor?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const mouseX = useMotionValue(180);
  const mouseY = useMotionValue(120);
  const opacity = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 220, damping: 28 });
  const smoothY = useSpring(mouseY, { stiffness: 220, damping: 28 });
  const smoothOpacity = useSpring(opacity, { stiffness: 200, damping: 26 });

  const background = useMotionTemplate`radial-gradient(360px circle at ${smoothX}px ${smoothY}px, ${spotlightColor}, transparent 70%)`;

  const updatePointer = (clientX: number, clientY: number) => {
    if (reduced) return;
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(clientX - rect.left);
    mouseY.set(clientY - rect.top);
    opacity.set(1);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) updatePointer(t.clientX, t.clientY);
      }}
      onMouseLeave={() => opacity.set(0)}
      onTouchEnd={() => opacity.set(0)}
      className={`relative overflow-hidden ${className}`}
    >
      {!reduced && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{ background, opacity: smoothOpacity }}
        />
      )}
      <div className="relative z-10 flex h-full w-full flex-col justify-between">
        {children}
      </div>
    </div>
  );
}
