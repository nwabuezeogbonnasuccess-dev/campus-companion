import type { ButtonHTMLAttributes, ReactNode } from "react";
import {
  Banknote,
  Building2,
  BookOpen,
  BusFront,
  Church,
  DoorOpen,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  Library,
  MapPin,
  Presentation,
  Printer,
  Shirt,
  ShoppingBasket,
  Utensils,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/lib/places";

export const categoryIcons: Record<Category, LucideIcon> = {
  faculty: GraduationCap,
  lecture: Presentation,
  office: Landmark,
  study: Library,
  hostel: House,
  food: Utensils,
  printing: Printer,
  books: BookOpen,
  laundry: Shirt,
  shopping: ShoppingBasket,
  transport: BusFront,
  money: Banknote,
  repairs: Wrench,
  health: HeartPulse,
  worship: Church,
  sport: Dumbbell,
  gate: DoorOpen,
  building: Building2,
  other: MapPin,
};

// A panel that slides up from the bottom on phones, and sits at the side on computers.
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
      className="sheet-up absolute inset-x-0 bottom-0 z-20 max-h-[62%] overflow-y-auto overscroll-contain rounded-t-3xl bg-page px-5 pt-5 pb-6 shadow-2xl ring-1 ring-line lg:right-auto lg:bottom-4 lg:left-4 lg:max-h-[calc(100%-6.5rem)] lg:w-96 lg:rounded-3xl"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-surface text-muted active:bg-surface-raised"
      >
        <X aria-hidden size={20} />
      </button>
      {children}
    </section>
  );
}

const looks = {
  main: "bg-sunrise text-on-sunrise",
  plain: "bg-surface text-ink ring-1 ring-line active:bg-surface-raised",
};

export function Button({
  children,
  look = "plain",
  className = "",
  ...rest
}: { look?: keyof typeof looks } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...rest}
      className={`press inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-semibold disabled:opacity-50 ${looks[look]} ${className}`}
    >
      {children}
    </button>
  );
}

// One tappable line in a list: icon, name, small detail, and an optional note on why it matched.
export function Row({
  icon: Icon,
  title,
  detail,
  hint,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  detail?: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <li>
      <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-4 py-2.5 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-sunrise-ink">
          <Icon aria-hidden size={18} strokeWidth={2.25} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug">{title}</span>
          {hint ? <span className="block truncate text-sm font-semibold text-sunrise-ink">{hint}</span> : null}
          {detail ? <span className="block truncate text-sm text-muted">{detail}</span> : null}
        </span>
      </button>
    </li>
  );
}

export const fieldClass =
  "mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-surface px-4 py-2.5 font-normal text-ink placeholder:text-muted";
