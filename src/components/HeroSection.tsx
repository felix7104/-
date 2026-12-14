import { PointerEvent, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ASSETS } from '../data/jamsilData';
import { ResilientImage } from './ResilientImage';
import { HeroLivingScene } from './HeroLivingScene';

const BLOOM_SIZE = 95;
const ATTACHED_HERO_IMAGE = '/assets/aistudio/________1_e41ae180.png';

export function HeroSection() {
  const trackRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [isPointerInside, setIsPointerInside] = useState(false);

  // Track scroll progress across the 2-screen hero scroll runway
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.35,
  });

  // First photo: subtle slow push-in and lift as user scrolls down
  const firstScale = useTransform(smoothProgress, [0, 0.75], [1, 1.1]);
  const firstY = useTransform(smoothProgress, [0, 0.75], ['0%', '-6%']);
  const firstOpacity = useTransform(smoothProgress, [0.15, 0.65], [1, 0]);

  // Attached photo: smoothly reveals upward with zoom-settle animation on scroll
  const secondOpacity = useTransform(smoothProgress, [0.1, 0.58], [0, 1]);
  const secondScale = useTransform(smoothProgress, [0.1, 0.72, 1], [1.14, 1, 1.04]);
  const secondY = useTransform(smoothProgress, [0.1, 0.68], ['12%', '0%']);

  // Smooth GPU-accelerated pointer position for the 95px red bloom overlay
  const rawX = useMotionValue(-BLOOM_SIZE);
  const rawY = useMotionValue(-BLOOM_SIZE);
  const bloomX = useSpring(rawX, { stiffness: 260, damping: 28, mass: 0.4 });
  const bloomY = useSpring(rawY, { stiffness: 260, damping: 28, mass: 0.4 });

  const updatePointerCoords = (event: PointerEvent<HTMLDivElement>) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    rawX.set(event.clientX - rect.left - BLOOM_SIZE / 2);
    rawY.set(event.clientY - rect.top - BLOOM_SIZE / 2);
  };

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (rect) {
      const nextX = event.clientX - rect.left - BLOOM_SIZE / 2;
      const nextY = event.clientY - rect.top - BLOOM_SIZE / 2;
      rawX.jump(nextX);
      rawY.jump(nextY);
      bloomX.jump(nextX);
      bloomY.jump(nextY);
    }
    setIsPointerInside(true);
  };

  const handlePointerLeave = () => {
    setIsPointerInside(false);
  };

  if (prefersReducedMotion) {
    return (
      <section
        id="top"
        aria-label="잠실 석촌호수 및 단지 전경"
        className="w-full bg-beige-200 border-b border-beige-300/80"
      >
        <h1 className="sr-only">
          홈런 공인중개사무소 - 잠실 1~5단지 매매·전월세·재건축 전문
        </h1>
        <div className="relative w-full h-[calc(100svh-5rem)] md:h-[calc(100svh-6rem)] min-h-[500px] overflow-hidden">
          <ResilientImage
            src={ASSETS.heroSeokchon}
            alt="잠실 석촌호수와 1~5단지 전경"
            fallbackTitle="잠실 석촌호수"
            className="w-full h-full object-cover object-center"
          />
        </div>
        <div className="relative w-full h-[calc(100svh-5rem)] md:h-[calc(100svh-6rem)] min-h-[500px] overflow-hidden">
          <ResilientImage
            src={ATTACHED_HERO_IMAGE}
            alt="잠실 아파트 단지 전경"
            fallbackTitle="잠실 1~5단지"
            className="w-full h-full object-cover object-center"
          />
        </div>
      </section>
    );
  }

  return (
    <section
      id="top"
      ref={trackRef}
      aria-label="잠실 석촌호수 및 단지 전경"
      className="relative w-full h-[195svh] bg-beige-200 border-b border-beige-300/80"
    >
      <h1 className="sr-only">
        홈런 공인중개사무소 - 잠실 1~5단지 매매·전월세·재건축 전문
      </h1>

      {/* Sticky full-viewport stage that transitions between photo 1 and attached photo 2 on scroll */}
      <div
        ref={frameRef}
        onPointerEnter={handlePointerEnter}
        onPointerMove={updatePointerCoords}
        onPointerLeave={handlePointerLeave}
        className="sticky top-20 md:top-24 w-full h-[calc(100svh-5rem)] md:h-[calc(100svh-6rem)] min-h-[500px] overflow-hidden bg-forest-950"
      >
        {/* Layer 1: Seokchon Lake & Jamsil skyline with 20s drone flight + living swaying branches */}
        <motion.div
          style={{ scale: firstScale, y: firstY, opacity: firstOpacity }}
          className="absolute inset-0 z-10 overflow-hidden will-change-transform"
        >
          <div className="w-full h-full animate-hero-drone">
            <HeroLivingScene
              src={ASSETS.heroSeokchon}
              alt="잠실 석촌호수와 1~5단지 전경"
              fallbackTitle="잠실 석촌호수"
              variant="seokchon"
            />
          </div>
        </motion.div>

        {/* Layer 2: Attached apartment complex photo with subtle swaying tree foliage revealed on scroll */}
        <motion.div
          style={{ opacity: secondOpacity, scale: secondScale, y: secondY }}
          className="absolute inset-0 z-20 will-change-transform"
        >
          <HeroLivingScene
            src={ATTACHED_HERO_IMAGE}
            alt="맑은 하늘 아래 펼쳐진 잠실 아파트 단지 전경"
            fallbackTitle="잠실 1~5단지"
            variant="complex"
          />
        </motion.div>

        {/* Red diffused glow following mouse pointer */}
        <motion.div
          aria-hidden="true"
          style={{ x: bloomX, y: bloomY }}
          animate={{
            opacity: isPointerInside ? 1 : 0,
            scale: isPointerInside ? 1 : 0.85,
          }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="hero-red-bloom pointer-events-none absolute top-0 left-0 z-30 w-[95px] h-[95px] rounded-full blur-md will-change-transform"
        />
      </div>
    </section>
  );
}
