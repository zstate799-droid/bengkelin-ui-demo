import { CircleDot, Disc, Droplet, Gauge, Snowflake, Sparkles, Wrench, Zap, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  wrench: Wrench,
  droplet: Droplet,
  gauge: Gauge,
  "circle-dot": CircleDot,
  disc: Disc,
  snowflake: Snowflake,
  zap: Zap,
  sparkles: Sparkles,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Wrench;
  return <Icon className={className} />;
}
