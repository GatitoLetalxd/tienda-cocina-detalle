import type { Category } from '../lib/types';

interface CategoryBarProps {
  categories: Category[];
  categoryThumbs: Record<string, string>;
  selectedSlug: string;
  onSelect: (slug: string) => void;
  totalProducts: number;
}

export default function CategoryBar({
  categories,
  categoryThumbs,
  selectedSlug,
  onSelect,
  totalProducts,
}: CategoryBarProps) {
  return (
    <nav
      aria-label="Filtrar por categoría"
      className="no-scrollbar flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap"
    >
      <button
        type="button"
        onClick={() => onSelect('all')}
        aria-pressed={selectedSlug === 'all'}
        className={`shrink-0 inline-flex items-center gap-2 rounded-full pl-1.5 pr-4 min-h-[42px] text-sm font-semibold transition-colors cursor-pointer ${
          selectedSlug === 'all'
            ? 'bg-[var(--terracotta)] text-white shadow-sm'
            : 'border border-[var(--border-warm)] bg-white text-[var(--espresso)] hover:border-[var(--terracotta)]/50'
        }`}
      >
        <img
          src="/brand/logo-emblem.webp"
          alt=""
          width={28}
          height={28}
          className="h-7 w-7 rounded-full border border-black/10 bg-[var(--bg-cream)] object-cover"
        />
        <span>Todo ({totalProducts})</span>
      </button>

      {categories.map((cat) => {
        const active = selectedSlug === cat.slug;
        const thumb = categoryThumbs[cat.slug];
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.slug)}
            aria-pressed={active}
            className={`shrink-0 inline-flex items-center gap-2 rounded-full ${
              thumb ? 'pl-1.5 pr-4' : 'px-4'
            } min-h-[42px] text-sm font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-[var(--terracotta)] text-white shadow-sm'
                : 'border border-[var(--border-warm)] bg-white text-[var(--espresso)] hover:border-[var(--terracotta)]/50'
            }`}
          >
            {thumb && (
              <img
                src={thumb}
                alt=""
                width={28}
                height={28}
                loading="lazy"
                decoding="async"
                className="h-7 w-7 rounded-full border border-black/10 bg-[var(--surface-soft)] object-cover"
              />
            )}
            <span>{cat.name}</span>
            {typeof cat.product_count === 'number' && cat.product_count > 0 && (
              <span className={`text-xs ${active ? 'text-white/85' : 'text-[var(--cocoa)]'}`}>
                {cat.product_count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
