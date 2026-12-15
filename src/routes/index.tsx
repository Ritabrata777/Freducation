import { useEffect, useRef, useState, useCallback } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { Icon } from "@/components/Icon";
import { supabase } from "@/integrations/supabase/client";
import { useMotionPref } from "@/hooks/use-motion-pref";
import { AtlasCanvas } from "@/components/landing/AtlasCanvas";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user) throw redirect({ to: "/home" });
  },
  head: () => ({
    meta: [
      { title: "Freducation — Regional learning, indexed and shared" },
      {
        name: "description",
        content:
          "Freducation is a regional knowledge hub for engineering learners. Upload, moderate, and discover high-signal course materials in one place.",
      },
      { property: "og:title", content: "Freducation — Regional learning, indexed and shared" },
      {
        property: "og:description",
        content:
          "Upload, moderate, and discover high-signal course materials from your region. Built for students, contributors, and moderators.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Landing,
});

const ANATOMY_LAYERS = [
  {
    code: "LAYER 01 // INDEX",
    title: "A living library, structured by place",
    body: "PDFs, lecture notes, video walkthroughs, and past papers — indexed by subject, region, university board, and language so you never dig through dead drive links again.",
    metric: "40+ Subjects",
  },
  {
    code: "LAYER 02 // TRUST",
    title: "Moderated in the open",
    body: "Automated checks flag broken links, unreadable scans, and duplicates. Trusted contributors publish instantaneously while every moderation decision stays logged.",
    metric: "100% Logged",
  },
  {
    code: "LAYER 03 // SIGNAL",
    title: "Requests, Q&A & progress",
    body: "Request missing coursework, upvote what your cohort needs most, ask questions inline on any material, and track reading progress across semesters.",
    metric: "12+ Regions",
  },
];

const FEATURES = [
  {
    icon: "menu_book",
    code: "01",
    title: "A living library",
    body: "PDFs, videos, notes, and past papers — indexed by subject, region, board, and language so you find the right thing fast.",
  },
  {
    icon: "diversity_3",
    code: "02",
    title: "Built by contributors",
    body: "Upload your own materials. Trusted contributors publish instantly; new contributors flow through review to keep quality high.",
  },
  {
    icon: "campaign",
    code: "03",
    title: "Request what's missing",
    body: "Post a request, upvote what matters, and get notified when a contributor fulfills it.",
  },
  {
    icon: "verified",
    code: "04",
    title: "Moderated, transparently",
    body: "Auto-flagging catches broken links, low-res scans, duplicates, and banned content. Every moderation action is logged.",
  },
  {
    icon: "forum",
    code: "05",
    title: "Discuss & Q&A",
    body: "Ask questions on any material, post answers, and mark helpful replies. Study together, not alone.",
  },
  {
    icon: "bookmark",
    code: "06",
    title: "Track your progress",
    body: "Save for later, mark reading, complete. Get a personalized feed of what to study next.",
  },
];

const REGIONS_DETAIL = [
  { name: "West Bengal", focus: "MAKAUT · JU · WBCHSE", tag: "REG // 01" },
  { name: "Maharashtra", focus: "SPPU · Mumbai Univ · MSBTE", tag: "REG // 02" },
  { name: "Karnataka", focus: "VTU · Bengaluru · Belagavi", tag: "REG // 03" },
  { name: "Tamil Nadu", focus: "Anna Univ · Chennai · Trichy", tag: "REG // 04" },
  { name: "Delhi NCR", focus: "DTU · NSUT · DU · GGSIPU", tag: "REG // 05" },
  { name: "Kerala", focus: "KTU · CUSAT · Calicut", tag: "REG // 06" },
  { name: "Gujarat", focus: "GTU · SVNIT · Nirma", tag: "REG // 07" },
  { name: "Punjab", focus: "PTU · Thapar · PEC", tag: "REG // 08" },
  { name: "Rajasthan", focus: "RTU · MNIT · Kota", tag: "REG // 09" },
  { name: "Odisha", focus: "BPUT · NITR · Ravenshaw", tag: "REG // 10" },
];

const SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Computer Science",
  "Electronics",
  "Mechanical",
  "Civil",
  "Economics",
];

const STEPS = [
  {
    n: "01",
    tag: "AUTHENTICATE",
    t: "Log in or sign up",
    b: "Continue with Google or email. Pick your region, board, and subjects in seconds.",
  },
  {
    n: "02",
    tag: "CONTRIBUTE",
    t: "Browse or contribute",
    b: "Filter the library by subject, region, and language. Upload your own notes — trusted contributors publish instantly.",
  },
  {
    n: "03",
    tag: "SYNTHESIZE",
    t: "Study, track, discuss",
    b: "Save for later, mark completed, ask questions on any material, and follow a feed personalized to your progress.",
  },
];

function Landing() {
  const { motionEnabled } = useMotionPref();

  const rootRef = useRef<HTMLDivElement>(null);
  const anatomyPinRef = useRef<HTMLElement>(null);
  const regionsPinRef = useRef<HTMLElement>(null);
  const regionsTrackRef = useRef<HTMLDivElement>(null);

  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const lenisRef = useRef<Lenis | null>(null);

  const [activeAnatomyLayer, setActiveAnatomyLayer] = useState(0);

  const counterRegionsRef = useRef<HTMLSpanElement>(null);
  const counterSubjectsRef = useRef<HTMLSpanElement>(null);
  const counterLoggedRef = useRef<HTMLSpanElement>(null);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -20, duration: 1.25 });
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !rootRef.current) return;

    document.documentElement.classList.add("atlas-no-scrollbar");

    gsap.registerPlugin(ScrollTrigger);

    // Lightweight native scroll sync fallback when reduced motion is enabled
    if (!motionEnabled) {
      const updateNative = () => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const p = Math.max(0, Math.min(1, window.scrollY / max));
        scrollProgressRef.current = p;
      };
      updateNative();
      window.addEventListener("scroll", updateNative, { passive: true });
      return () => {
        document.documentElement.classList.remove("atlas-no-scrollbar");
        window.removeEventListener("scroll", updateNative);
      };
    }

    // Lenis smooth inertial scrolling synced with GSAP ticker
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", (e: { velocity: number }) => {
      scrollVelocityRef.current = e.velocity;
      ScrollTrigger.update();
    });

    const tickerCb = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // 1. Global scroll progress for WebGL stage
      ScrollTrigger.create({
        trigger: rootRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      // 2. Hero staggered reveal (runs immediately on mount)
      gsap.from("[data-hero-reveal]", {
        y: 26,
        opacity: 0,
        duration: 0.9,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      // 3. Pinned Anatomy Dissection Section (mirrors Atlas pinned spec breakdown)
      if (anatomyPinRef.current) {
        const counters = { regions: 0, subjects: 0, logged: 0 };

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: anatomyPinRef.current,
            start: "top top",
            end: "+=170%",
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            onUpdate: (self) => {
              const idx = Math.min(2, Math.floor(self.progress * 3));
              setActiveAnatomyLayer(idx);
            },
          },
        });

        tl.to(
          counters,
          {
            regions: 12,
            subjects: 40,
            logged: 100,
            duration: 1,
            ease: "none",
            onUpdate: () => {
              if (counterRegionsRef.current) {
                counterRegionsRef.current.textContent = `${Math.round(counters.regions)}+`;
              }
              if (counterSubjectsRef.current) {
                counterSubjectsRef.current.textContent = `${Math.round(counters.subjects)}+`;
              }
              if (counterLoggedRef.current) {
                counterLoggedRef.current.textContent = `${Math.round(counters.logged)}%`;
              }
            },
          },
          0
        );

        tl.fromTo(
          "[data-anatomy-progress-fill]",
          { scaleX: 0 },
          { scaleX: 1, duration: 1, ease: "none" },
          0
        );
      }

      // 4. Pinned Horizontal Lookbook for Regions & About (mirrors Atlas lookbook)
      if (regionsPinRef.current && regionsTrackRef.current) {
        const track = regionsTrackRef.current;
        const getScrollAmount = () =>
          Math.max(0, track.scrollWidth - window.innerWidth + 96);

        gsap.to(track, {
          x: () => -getScrollAmount(),
          ease: "none",
          scrollTrigger: {
            trigger: regionsPinRef.current,
            start: "top top",
            end: () => `+=${Math.max(900, getScrollAmount())}`,
            pin: true,
            scrub: 0.9,
            invalidateOnRefresh: true,
            anticipatePin: 1,
          },
        });
      }

      // 5. Staggered reveal for feature matrix & protocol steps
      gsap.utils.toArray<HTMLElement>("[data-scroll-group]").forEach((group) => {
        const items = group.querySelectorAll("[data-scroll-item]");
        if (!items.length) return;
        gsap.from(items, {
          y: 34,
          opacity: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: group,
            start: "top 82%",
            once: true,
          },
        });
      });
    }, rootRef);

    return () => {
      document.documentElement.classList.remove("atlas-no-scrollbar");
      ctx.revert();
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [motionEnabled]);

  return (
    <div ref={rootRef} className="relative min-h-screen text-white antialiased overflow-x-clip">
      {/* Liquid-glass SVG displacement filter for .lg-header */}
      <svg style={{ position: "absolute", width: 0, height: 0 }} aria-hidden="true">
        <defs>
          <filter id="lg-dist" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.008 0.008"
              numOctaves="2"
              seed="92"
              result="noise"
            />
            <feGaussianBlur in="noise" stdDeviation="2" result="blurred" />
            <feDisplacementMap
              in="SourceGraphic"
              in2="blurred"
              scale="70"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Fixed 3D WebGL Atlas Stage */}
      <AtlasCanvas
        scrollProgressRef={scrollProgressRef}
        scrollVelocityRef={scrollVelocityRef}
        motionEnabled={motionEnabled}
      />

      {/* Subtle atmospheric architectural grid + vignette */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none atlas-grid-bg opacity-45"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[2] pointer-events-none atlas-vignette"
      />

      {/* Floating Liquid-Glass Nav */}
      <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-container-max">
        <div className="lg-header h-14">
          <div className="lg-filter" />
          <div className="lg-overlay" />
          <div className="lg-specular" />
          <div className="lg-content flex items-center justify-between">
            <Link
              to="/"
              className="flex items-center gap-2 font-headline-md text-[20px] text-primary font-bold"
            >
              <span className="w-7 h-7 rounded-lg bg-primary/20 text-primary flex items-center justify-center">
                <Icon name="school" style={{ fontSize: 18 }} />
              </span>
              Freducation
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {[
                { id: "anatomy", label: "Anatomy" },
                { id: "regions", label: "Regions" },
                { id: "features", label: "Features" },
                { id: "protocol", label: "How it works" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="px-3 py-2 rounded-full text-text-secondary hover:text-white hover:bg-glass-surface font-label-sm text-label-sm uppercase tracking-widest cursor-pointer transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="flex items-center gap-2">
              <Link
                to="/auth/login"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary text-on-primary font-label-sm text-label-sm uppercase tracking-widest shadow-lg shadow-primary/20 hover:brightness-110"
              >
                <Icon name="login" style={{ fontSize: 16 }} />
                Login
              </Link>
              <Link
                to="/auth/signup"
                className="hidden sm:inline-flex px-4 py-1.5 rounded-full bg-glass-surface border border-glass-border text-white font-label-sm text-label-sm uppercase tracking-widest hover:bg-white/10"
              >
                Sign up
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Layer above WebGL Canvas */}
      <main className="relative z-10">
        {/* ==============================================================
            CHAPTER 01 — HERO STAGE
           ============================================================== */}
        <section
          id="atlas"
          className="relative min-h-screen flex flex-col justify-between pt-28 pb-10 px-gutter"
        >
          <div className="max-w-container-max mx-auto w-full flex-1 flex items-center">
            <div className="max-w-2xl">
              <div data-hero-reveal className="flex items-center gap-3">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-glass-surface border border-glass-border text-text-secondary font-mono-code text-[11px] uppercase tracking-[0.18em]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Open · Community-moderated · Free
                </span>
                <span className="hidden sm:inline-block font-mono-code text-[11px] uppercase tracking-[0.2em] text-text-subtle">
                  INDEX // 01
                </span>
              </div>

              <h1
                data-hero-reveal
                className="mt-7 font-headline-md text-[46px] sm:text-[60px] lg:text-[74px] leading-[0.98] tracking-tight text-white"
              >
                A shared library for the way{" "}
                <span className="font-editorial italic font-normal text-white/95 tracking-normal">
                  your region actually studies.
                </span>
              </h1>

              <p
                data-hero-reveal
                className="mt-6 max-w-xl font-body-md text-text-secondary text-[16px] sm:text-[18px] leading-relaxed"
              >
                Freducation is where students, contributors, and moderators gather the notes, past papers, and lectures that matter — indexed by subject, region, board, and language.
              </p>

              <div data-hero-reveal className="mt-9 flex flex-wrap items-center gap-3">
                <Link
                  to="/auth/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary font-label-sm text-label-sm uppercase tracking-widest shadow-xl shadow-primary/30 hover:brightness-110"
                >
                  <Icon name="login" style={{ fontSize: 18 }} />
                  Login to continue
                </Link>
                <Link
                  to="/auth/signup"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-glass-surface border border-glass-border text-white font-label-sm text-label-sm uppercase tracking-widest hover:bg-white/10"
                >
                  Create account
                  <Icon name="arrow_forward" style={{ fontSize: 18 }} />
                </Link>
                <button
                  type="button"
                  onClick={() => scrollToSection("anatomy")}
                  className="inline-flex items-center gap-2 px-4 py-3 text-text-secondary hover:text-white font-mono-code text-[12px] uppercase tracking-[0.18em] cursor-pointer transition-colors"
                >
                  Explore 3D Atlas
                  <Icon name="south" style={{ fontSize: 15 }} />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Hero Telemetry Strip */}
          <div
            data-hero-reveal
            className="max-w-container-max mx-auto w-full pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-6"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8">
              {[
                { k: "Regions", v: "12+" },
                { k: "Subjects", v: "40+" },
                { k: "Contributors", v: "Growing" },
                { k: "Moderation logged", v: "100%" },
              ].map((stat) => (
                <div key={stat.k}>
                  <div className="font-headline-md text-[22px] text-white tracking-tight">
                    {stat.v}
                  </div>
                  <div className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-text-muted">
                    {stat.k}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:flex items-center gap-3 font-mono-code text-[11px] uppercase tracking-[0.22em] text-text-muted">
              <span>Scroll to dissect</span>
              <span className="w-10 h-px bg-white/30 relative overflow-hidden">
                <span className="atlas-scroll-indicator absolute inset-y-0 left-0 w-4 bg-white animate-pulse" />
              </span>
            </div>
          </div>
        </section>

        {/* ==============================================================
            CHAPTER 02 — PINNED 3D DISSECTION / ANATOMY OF THE LIBRARY
           ============================================================== */}
        <section
          id="anatomy"
          ref={anatomyPinRef}
          className="relative min-h-screen flex items-center py-24 px-gutter"
        >
          <div className="max-w-container-max mx-auto w-full grid lg:grid-cols-12 gap-8 items-center">
            {/* Left spacer lets the exploded 3D Knowledge Atlas breathe cleanly */}
            <div className="lg:col-span-5 space-y-6">
              <div className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-text-muted">
                02 // EXPLODED ARCHITECTURE
              </div>
              <h2 className="font-headline-md text-[34px] sm:text-[44px] leading-[1.08] tracking-tight text-white">
                Anatomy of a{" "}
                <span className="font-editorial italic font-normal text-white/95">
                  trustworthy
                </span>{" "}
                knowledge hub.
              </h2>
              <p className="font-body-md text-text-secondary text-[16px] leading-relaxed">
                As you scroll, the Knowledge Atlas separates into its three operating layers — indexing, open moderation, and cohort synthesis.
              </p>

              {/* Animated Scrubbed Spec Counters */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="bento-card p-4">
                  <div className="font-headline-md text-[26px] sm:text-[30px] text-white">
                    <span ref={counterRegionsRef}>12+</span>
                  </div>
                  <div className="mt-1 font-mono-code text-[10px] uppercase tracking-[0.16em] text-text-muted">
                    Regions
                  </div>
                </div>
                <div className="bento-card p-4">
                  <div className="font-headline-md text-[26px] sm:text-[30px] text-white">
                    <span ref={counterSubjectsRef}>40+</span>
                  </div>
                  <div className="mt-1 font-mono-code text-[10px] uppercase tracking-[0.16em] text-text-muted">
                    Subjects
                  </div>
                </div>
                <div className="bento-card p-4">
                  <div className="font-headline-md text-[26px] sm:text-[30px] text-white">
                    <span ref={counterLoggedRef}>100%</span>
                  </div>
                  <div className="mt-1 font-mono-code text-[10px] uppercase tracking-[0.16em] text-text-muted">
                    Logged
                  </div>
                </div>
              </div>

              {/* Layer scrub bar */}
              <div className="pt-2">
                <div className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-[0.2em] text-text-muted mb-2">
                  <span>Dissection progress</span>
                  <span>Layer 0{activeAnatomyLayer + 1} / 03</span>
                </div>
                <div className="h-[2px] w-full bg-white/15 rounded-full overflow-hidden">
                  <div
                    data-anatomy-progress-fill
                    className="h-full bg-white origin-left"
                    style={{ transform: motionEnabled ? "scaleX(0)" : "scaleX(1)" }}
                  />
                </div>
              </div>
            </div>

            {/* Right Spec Cards highlighting active layer on scrub */}
            <div className="lg:col-span-6 lg:col-start-7 space-y-4">
              {ANATOMY_LAYERS.map((layer, idx) => {
                const isActive = !motionEnabled || idx === activeAnatomyLayer;
                return (
                  <div
                    key={layer.code}
                    className={`bento-card p-6 transition-all duration-500 ${
                      isActive
                        ? "border-white/35 bg-surface/75 shadow-2xl scale-[1.01]"
                        : "opacity-45 border-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-text-secondary">
                        {layer.code}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono-code text-[10px] uppercase tracking-widest text-white">
                        {layer.metric}
                      </span>
                    </div>
                    <h3 className="mt-3 font-headline-md text-[20px] text-white">
                      {layer.title}
                    </h3>
                    <p className="mt-2 font-body-md text-[14px] text-text-secondary leading-relaxed">
                      {layer.body}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ==============================================================
            CHAPTER 03 — HORIZONTAL LOOKBOOK (REGIONS & ABOUT)
           ============================================================== */}
        <section
          id="regions"
          ref={regionsPinRef}
          className="relative min-h-screen flex flex-col justify-center py-20 overflow-hidden"
        >
          <div className="max-w-container-max mx-auto w-full px-gutter mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-text-muted">
                03 // REGIONAL LOOKBOOK
              </div>
              <h2 className="mt-2 font-headline-md text-[32px] sm:text-[42px] leading-tight text-white">
                Materials from learners{" "}
                <span className="font-editorial italic font-normal">
                  across the map.
                </span>
              </h2>
            </div>
            <div className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-text-muted">
              {motionEnabled ? "Scroll to glide horizontally →" : "Regional coverage"}
            </div>
          </div>

          <div
            ref={regionsTrackRef}
            className={`flex gap-5 px-gutter ${
              motionEnabled ? "w-max flex-nowrap" : "flex-wrap max-w-container-max mx-auto"
            }`}
          >
            {/* Editorial About Lead Card */}
            <article className="bento-card p-8 w-[84vw] sm:w-[460px] shrink-0 flex flex-col justify-between border-white/25">
              <div>
                <span className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-primary">
                  ABOUT FREDUCATION
                </span>
                <h3 className="mt-4 font-headline-md text-[26px] leading-snug text-white">
                  Wikipedia's openness. Notion's structure.{" "}
                  <span className="font-editorial italic font-normal text-white/90">
                    Built for regional coursework.
                  </span>
                </h3>
                <p className="mt-4 font-body-md text-[15px] text-text-secondary leading-relaxed">
                  Study materials are scattered across chats and drives — and the best ones stay locked in the notebooks of a few seniors. Freducation gathers them in one place so anyone in your region can find, verify, and build on them.
                </p>
              </div>
              <div className="mt-8 pt-4 border-t border-white/10 flex items-center justify-between font-mono-code text-[11px] uppercase tracking-[0.18em] text-text-muted">
                <span>10+ Major Hubs</span>
                <span>Open Access</span>
              </div>
            </article>

            {/* Regional Index Cards */}
            {REGIONS_DETAIL.map((reg) => (
              <article
                key={reg.name}
                className="bento-card p-7 w-[76vw] sm:w-[320px] shrink-0 flex flex-col justify-between hover:border-white/35 transition-colors group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono-code text-[11px] tracking-[0.2em] text-text-muted">
                      {reg.tag}
                    </span>
                    <Icon
                      name="public"
                      className="text-white/40 group-hover:text-white transition-colors"
                      style={{ fontSize: 18 }}
                    />
                  </div>
                  <h3 className="mt-8 font-headline-md text-[26px] text-white tracking-tight">
                    {reg.name}
                  </h3>
                  <p className="mt-2 font-mono-code text-[12px] text-text-secondary tracking-wide">
                    {reg.focus}
                  </p>
                </div>

                <div className="mt-10 pt-4 border-t border-white/10 flex items-center justify-between">
                  <span className="font-label-sm text-[11px] uppercase tracking-widest text-text-muted">
                    Indexed streams
                  </span>
                  <Link
                    to="/auth/login"
                    className="inline-flex items-center gap-1 font-mono-code text-[11px] uppercase tracking-widest text-white hover:underline"
                  >
                    Browse
                    <Icon name="arrow_forward" style={{ fontSize: 14 }} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* ==============================================================
            FEATURE MATRIX & SUBJECT SHELF
           ============================================================== */}
        <section id="features" className="py-24 px-gutter">
          <div className="max-w-container-max mx-auto space-y-12">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <span className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-text-muted">
                  CAPABILITIES // INDEX
                </span>
                <h2 className="mt-3 font-headline-md text-[32px] sm:text-[40px] leading-tight text-white">
                  Everything a study community needs,{" "}
                  <span className="font-editorial italic font-normal">
                    without the chaos.
                  </span>
                </h2>
              </div>
              <Link
                to="/auth/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-glass-surface border border-glass-border text-white font-label-sm text-label-sm uppercase tracking-widest hover:bg-white/10"
              >
                Open library
                <Icon name="arrow_forward" style={{ fontSize: 16 }} />
              </Link>
            </div>

            <div
              data-scroll-group
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter"
            >
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  data-scroll-item
                  className="bento-card p-6 flex flex-col justify-between gap-4 hover:border-white/35 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-full bg-white/10 border border-white/15 text-white flex items-center justify-center">
                        <Icon name={f.icon} style={{ fontSize: 20 }} />
                      </div>
                      <span className="font-mono-code text-[11px] tracking-[0.2em] text-text-muted">
                        {f.code}
                      </span>
                    </div>
                    <h3 className="mt-5 font-headline-md text-[19px] text-white">
                      {f.title}
                    </h3>
                    <p className="mt-2 font-body-md text-text-secondary text-[14px] leading-relaxed">
                      {f.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Subjects Shelf */}
            <div data-scroll-group className="bento-card p-8">
              <div
                data-scroll-item
                className="flex flex-wrap items-center justify-between gap-4 mb-6"
              >
                <div>
                  <div className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-text-muted">
                    BROWSE BY SUBJECT
                  </div>
                  <h3 className="mt-2 font-headline-md text-[24px] text-white">
                    Every core stream, one shelf.
                  </h3>
                </div>
                <Link
                  to="/auth/login"
                  className="text-primary font-label-sm text-label-sm uppercase tracking-widest hover:underline"
                >
                  Open library →
                </Link>
              </div>
              <div data-scroll-item className="flex flex-wrap gap-2">
                {SUBJECTS.map((s) => (
                  <Link
                    key={s}
                    to="/auth/login"
                    className="px-4 py-2 rounded-lg bg-glass-surface border border-glass-border text-white/90 font-label-sm text-label-sm hover:bg-white/15 hover:border-white/30 transition-colors"
                  >
                    {s}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ==============================================================
            CHAPTER 04 — PROTOCOL CONVERGENCE (THREE STEPS)
           ============================================================== */}
        <section id="protocol" className="py-24 px-gutter">
          <div className="max-w-container-max mx-auto">
            <div className="max-w-2xl">
              <span className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-text-muted">
                04 // PROTOCOL
              </span>
              <h2 className="mt-3 font-headline-md text-[32px] sm:text-[42px] leading-tight text-white">
                Three steps from empty tab to{" "}
                <span className="font-editorial italic font-normal">
                  next study session.
                </span>
              </h2>
            </div>

            <div data-scroll-group className="mt-12 grid md:grid-cols-3 gap-gutter">
              {STEPS.map((s) => (
                <div
                  key={s.n}
                  data-scroll-item
                  className="bento-card p-7 flex flex-col justify-between min-h-[230px] hover:border-white/35 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-headline-md text-[32px] text-white">
                      {s.n}
                    </span>
                    <span className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-text-muted">
                      {s.tag}
                    </span>
                  </div>
                  <div className="mt-8">
                    <h3 className="font-headline-md text-[20px] text-white">
                      {s.t}
                    </h3>
                    <p className="mt-2 font-body-md text-text-secondary text-[14px] leading-relaxed">
                      {s.b}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ==============================================================
            CHAPTER 05 — FINAL PORTAL CTA
           ============================================================== */}
        <section
          id="portal"
          className="min-h-[82vh] flex items-center justify-center py-24 px-gutter"
        >
          <div
            data-scroll-group
            className="max-w-3xl w-full mx-auto bento-card p-10 sm:p-14 text-center relative overflow-hidden border-white/25"
          >
            <div
              className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10 blur-3xl pointer-events-none"
              aria-hidden
            />
            <div
              data-scroll-item
              className="relative flex flex-col items-center"
            >
              <span className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-text-muted">
                05 // PORTAL
              </span>
              <h2 className="mt-4 font-headline-md text-[38px] sm:text-[52px] leading-[1.05] text-white">
                Ready to{" "}
                <span className="font-editorial italic font-normal">
                  jump in?
                </span>
              </h2>
              <p className="mt-4 max-w-lg font-body-md text-text-secondary text-[16px]">
                Log in to open the regional knowledge library, or create a free account in seconds.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/auth/login"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-primary text-on-primary font-label-sm text-label-sm uppercase tracking-widest shadow-xl shadow-primary/30 hover:brightness-110"
                >
                  <Icon name="login" style={{ fontSize: 18 }} />
                  Login
                </Link>
                <Link
                  to="/auth/signup"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-glass-surface border border-glass-border text-white font-label-sm text-label-sm uppercase tracking-widest hover:bg-white/10"
                >
                  Sign up free
                  <Icon name="arrow_forward" style={{ fontSize: 18 }} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-10 px-gutter border-t border-glass-border bg-black/25 backdrop-blur-sm">
          <div className="max-w-container-max mx-auto flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-code text-[12px] text-text-secondary">
              © {new Date().getFullYear()} Freducation — Knowledge Atlas
            </span>
            <div className="flex items-center gap-5 text-text-secondary font-label-sm text-label-sm uppercase tracking-widest">
              <button
                type="button"
                onClick={() => scrollToSection("anatomy")}
                className="hover:text-white cursor-pointer"
              >
                Anatomy
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("regions")}
                className="hover:text-white cursor-pointer"
              >
                Regions
              </button>
              <button
                type="button"
                onClick={() => scrollToSection("features")}
                className="hover:text-white cursor-pointer"
              >
                Features
              </button>
              <Link to="/auth/login" className="hover:text-white">
                Login
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
