"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import AIOrb from "@/components/AIOrb";

export default function LandingPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="mb-8"
      >
        <AIOrb size={30} />
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.35, ease: "easeOut" }}
        className="text-4xl font-bold tracking-tight text-ink sm:text-6xl"
      >
        Ecole
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.75, ease: "easeOut" }}
        className="mt-5 text-lg font-medium tracking-wide text-ink-muted sm:text-xl"
      >
        LEARN DIFFERENT. <span className="text-ink">LEARN YOUR WAY.</span>
      </motion.p>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 1.05 }}
        className="mt-4 max-w-md text-sm text-ink-muted"
      >
        One teacher. Fifty students. Fifty learning paths. One intelligent classroom.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 1.35, ease: "easeOut" }}
        className="mt-10"
      >
        <Link href="/login" className="btn-primary text-base">
          Get Started
          <ArrowRight size={18} />
        </Link>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 1.6 }}
        className="absolute bottom-8 text-xs text-ink-muted/70"
      >
        Traditional classrooms give every student the same lesson. Ecole adapts to you.
      </motion.p>
    </div>
  );
}
