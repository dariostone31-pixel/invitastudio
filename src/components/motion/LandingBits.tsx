"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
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
  wordClassName?: string;
}

/**
 * Pieza 1 (React Bits style): BlurText palabra por palabra con enfoque editorial nítido.
 * Nota importante: `wordClassName` aplica la clase de brillo directamente sobre cada palabra
 * para evitar romper -webkit-background-clip: text dentro de padres con transform.
 */
export function BlurText({
  segments,
  delay = 0.08,
  step = 0.09,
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
          <span key={idx} className={`${seg.className || ""} ${seg.wordClassName || ""}`}>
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
                  className={`inline-block ${seg.wordClassName || ""}`}
                  initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={{
                    duration: 0.78,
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
 * Pieza 2 (React Bits style): RotatingText para palabras clave del evento en vivo.
 */
export function RotatingText({
  words,
  intervalMs = 2400,
  className = "",
}: {
  words: string[];
  intervalMs?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced || words.length <= 1) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [words.length, intervalMs, reduced]);

  if (reduced) {
    return <span className={className}>{words[0]}</span>;
  }

  return (
    <span className={`relative inline-flex overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          initial={{ y: "85%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-85%", opacity: 0, filter: "blur(4px)" }}
          transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
          className="inline-block whitespace-nowrap"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Pieza 3 (React Bits style): ShinyText visible para badges editoriales.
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
 * Pieza 4 (React Bits style): CountUp perceptible.
 */
export function CountUp({
  to,
  from = 0,
  prefix = "",
  suffix = "",
  duration = 1.4,
  delay = 0.25,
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
  const isInView = useInView(ref, { once: true, amount: 0.35 });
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
 * Pieza 5 (React Bits style): SpotlightCard visible para PC (puntero) y móvil (toque).
 */
export function SpotlightCard({
  children,
  spotlightColor = "rgba(200, 155, 84, 0.32)",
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

  const background = useMotionTemplate`radial-gradient(380px circle at ${smoothX}px ${smoothY}px, ${spotlightColor}, transparent 70%)`;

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

/**
 * Pieza 6 (React Bits style): Cinta editorial continua con los diferenciales reales de la app.
 */
export function EditorialMarquee({ items }: { items: string[] }) {
  const loop = [...items, ...items];
  return (
    <div
      aria-label="Diferenciales destacados"
      className="relative overflow-hidden border-b border-[#C89B54]/20 bg-[#2A121B] py-2.5 text-[#FAF7F2]"
    >
      <div className="animate-marquee-slow items-center gap-7 px-4 text-[11px] font-semibold uppercase tracking-[0.2em]">
        {loop.map((item, i) => (
          <span key={i} className="inline-flex shrink-0 items-center gap-7 whitespace-nowrap">
            <span>{item}</span>
            <span aria-hidden="true" className="text-[#E6C37A]">
              ✦
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
