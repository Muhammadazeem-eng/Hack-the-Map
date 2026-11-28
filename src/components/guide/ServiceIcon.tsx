import {
  Armchair,
  BedDouble,
  Briefcase,
  CircleEllipsis,
  HeartHandshake,
  Landmark,
  Luggage,
  Mail,
  Scale,
  Shirt,
  ShowerHead,
  Stethoscope,
  Utensils,
  type LucideIcon,
} from "lucide-react";

// Icon names are stored with each service type. Unknown names fall back to a neutral icon.
const icons: Record<string, LucideIcon> = {
  Armchair,
  BedDouble,
  Briefcase,
  CircleEllipsis,
  HeartHandshake,
  Landmark,
  Luggage,
  Mail,
  Scale,
  Shirt,
  ShowerHead,
  Stethoscope,
  Utensils,
};

/** Decorative icon for a service type. Always show the type's name next to it. */
export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? CircleEllipsis;
  return <Icon aria-hidden="true" className={className} />;
}
