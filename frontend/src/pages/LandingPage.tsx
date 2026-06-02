import { Link } from "react-router-dom";
import { motion, useInView } from "framer-motion";
import * as React from "react";
import { ArrowRight, Shield, Sparkles, Zap, Droplets, LayoutGrid } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

function useSectionInView() {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px -10% 0px" });
  return { ref, inView };
}

function Section({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { ref, inView } = useSectionInView();
  return (
    <motion.section
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 14, filter: "blur(10px)" }}
      animate={inView ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.section>
  );
}

export default function LandingPage() {
  return (
    <div className="relative">
      <Section className="relative overflow-hidden rounded-3xl border border-border/50 bg-card/30 p-6 shadow-[0_0_0_1px_hsl(var(--border)/0.25),0_30px_80px_hsl(222_47%_2%/0.55)] backdrop-blur-xl sm:p-10 fx-noise">
        <div className="pointer-events-none absolute inset-0">
          <motion.div
            className="absolute -top-10 left-1/2 h-[340px] w-[340px] -translate-x-1/2 rounded-full bg-primary/25 blur-[90px]"
            animate={{ y: [0, 10, 0], opacity: [0.55, 0.8, 0.55] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute -bottom-24 right-[-80px] h-[420px] w-[420px] rounded-full bg-fuchsia-500/10 blur-[110px]"
            animate={{ x: [0, -12, 0], y: [0, 8, 0] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.18),transparent_55%)]" />
        </div>

        <div className="relative grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
          <div>
            <h1 className="text-balance text-4xl font-extrabold tracking-tight sm:text-5xl">
              Trade, provide liquidity, and manage positions{" "}
              <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
                with a smoother DEX experience
              </span>
              .
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              ArbDEX brings fast swaps, clean pool management, and position tracking into a focused, beautiful UI—built
              for clarity, speed, and confidence.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="gap-2">
                <Link to="/swap">
                  Launch App <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="gap-2">
                <Link to="/pool">
                  Explore Pools <Droplets className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/30 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary/80" />
                Low-friction UX
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/30 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400/80" />
                Focused layouts
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/30 px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300/80" />
                Smooth motion
              </span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, rotate: -1 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
            className="relative"
          >
            <Card className="fx-glass fx-ring rounded-3xl p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/15 ring-1 ring-border/60">
                  <BrandMark className="h-7 w-7" />
                </div>
                <div>
                  <div className="text-sm font-semibold">ArbDEX</div>
                  <div className="text-xs text-muted-foreground">Your all-in-one trading surface</div>
                </div>
              </div>

              <div className="mt-6 grid gap-3">
                {[
                  { icon: Zap, title: "Fast swaps", desc: "Instant quotes, clean confirmation." },
                  { icon: Sparkles, title: "Beautiful pools", desc: "Create & view liquidity positions." },
                  { icon: Shield, title: "Confidence-first", desc: "Readable fees & state at a glance." },
                ].map((f) => (
                  <div
                    key={f.title}
                    className="flex items-start gap-3 rounded-2xl border border-border/50 bg-background/30 p-4"
                  >
                    <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-accent ring-1 ring-border/60">
                      <f.icon className="h-4 w-4 text-foreground/90" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{f.title}</div>
                      <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{f.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </motion.div>
        </div>
      </Section>

      <Section className="mt-10">
        <Card className="fx-glass rounded-3xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-base font-semibold">Jump in</div>
              <div className="mt-1 text-sm text-muted-foreground">Swap, pool, or positions—pick a path.</div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="gap-2">
                <Link to="/swap">
                  Swap <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="gap-2">
                <Link to="/pool">
                  Pool <Droplets className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="gap-2">
                <Link to="/positions">
                  Positions <LayoutGrid className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </Card>
      </Section>
    </div>
  );
}

