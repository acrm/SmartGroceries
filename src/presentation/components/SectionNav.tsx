import { useEffect, useRef, useState } from 'react';
import { PackageOpen, ClipboardList, ShoppingBag, History } from 'lucide-react';

const SECTIONS = [
  { id: 'catalog',     label: 'Ассортимент', Icon: PackageOpen },
  { id: 'preparation', label: 'К покупке',   Icon: ClipboardList },
  { id: 'store',       label: 'В корзине',   Icon: ShoppingBag },
  { id: 'history',     label: 'Чеки',        Icon: History },
] as const;

type SectionId = typeof SECTIONS[number]['id'];

export const SectionNav = () => {
  const [activeSection, setActiveSection] = useState<SectionId>('catalog');

  // Track which section is most visible via IntersectionObserver
  const visibilityRef = useRef<Record<SectionId, number>>({
    catalog: 0, preparation: 0, store: 0, history: 0,
  });

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    SECTIONS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          visibilityRef.current[id as SectionId] = entry.intersectionRatio;
          const best = (Object.entries(visibilityRef.current) as [SectionId, number][])
            .reduce((a, b) => (b[1] > a[1] ? b : a));
          if (best[1] > 0) setActiveSection(best[0]);
        },
        { threshold: Array.from({ length: 11 }, (_, i) => i / 10) }
      );

      observer.observe(el);
      observers.push(observer);
    });

    // Listen for programmatic scroll events from store actions
    const handleScrollTo = (e: Event) => {
      const sectionId = (e as CustomEvent<string>).detail;
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    };
    window.addEventListener('sg:scroll-to', handleScrollTo);

    return () => {
      observers.forEach(o => o.disconnect());
      window.removeEventListener('sg:scroll-to', handleScrollTo);
    };
  }, []);

  const scrollTo = (id: SectionId) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <nav className="section-nav">
      {SECTIONS.map(({ id, label, Icon }) => (
        <button
          key={id}
          className={`nav-btn${activeSection === id ? ' active' : ''}`}
          onClick={() => scrollTo(id)}
        >
          <Icon size={20} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
};
