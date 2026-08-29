import { Sparkles } from "lucide-react";

export default function AIOrb({ size = 18, active = true }: { size?: number; active?: boolean }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-accent/10 text-accent ${
        active ? "animate-breathe" : ""
      }`}
      style={{ width: size * 1.9, height: size * 1.9 }}
      aria-hidden="true"
    >
      <Sparkles size={size} strokeWidth={2} />
    </span>
  );
}
