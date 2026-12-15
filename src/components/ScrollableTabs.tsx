"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface ScrollableTabsProps {
  children: ReactNode;
  /** Class untuk elemen <nav> yang bisa digulir (jarak antar tab, dsb.). */
  className?: string;
}

/**
 * Baris tab yang bisa digulir horizontal, dengan tombol kiri/kanan di tiap ujung.
 * Tombol hanya tampil bila masih ada tab tersembunyi di arah tersebut.
 */
export default function ScrollableTabs({ children, className = "" }: ScrollableTabsProps) {
  const navRef = useRef<HTMLElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateArrows = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    setCanScrollLeft(nav.scrollLeft > 1);
    setCanScrollRight(nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    updateArrows();
    nav.addEventListener("scroll", updateArrows, { passive: true });
    // Lebar layar berubah atau tab muncul/hilang (mis. sesuai permission) → hitung ulang.
    const resizeObserver = new ResizeObserver(updateArrows);
    resizeObserver.observe(nav);
    const mutationObserver = new MutationObserver(updateArrows);
    mutationObserver.observe(nav, { childList: true, subtree: true });
    return () => {
      nav.removeEventListener("scroll", updateArrows);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [updateArrows]);

  const scrollBy = (direction: -1 | 1) => {
    const nav = navRef.current;
    if (!nav) return;
    nav.scrollBy({ left: direction * Math.max(nav.clientWidth * 0.7, 120), behavior: "smooth" });
  };

  const arrowClass =
    "absolute top-0 bottom-0 z-10 flex w-10 items-start pt-0.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors";

  return (
    <div className="relative">
      {canScrollLeft && (
        <button
          type="button"
          aria-label="Gulir tab ke kiri"
          onClick={() => scrollBy(-1)}
          className={`${arrowClass} left-0 justify-start bg-gradient-to-r from-[var(--bg-main)] from-60% to-transparent`}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      <nav ref={navRef} className={`flex overflow-x-auto no-scrollbar ${className}`}>
        {children}
      </nav>
      {canScrollRight && (
        <button
          type="button"
          aria-label="Gulir tab ke kanan"
          onClick={() => scrollBy(1)}
          className={`${arrowClass} right-0 justify-end bg-gradient-to-l from-[var(--bg-main)] from-60% to-transparent`}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
