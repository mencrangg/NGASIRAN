/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Scrollable Category Bar with Mouse Drag & Wheel Support for PC
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface CategoryScrollProps {
  children: React.ReactNode;
  className?: string;
}

export const CategoryScroll: React.FC<CategoryScrollProps> = ({
  children,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollStart, setScrollStart] = useState(0);
  const dragDistanceRef = useRef(0);

  const checkScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 5);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 5);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    checkScroll();

    // Horizontal wheel scroll listener for PC mouse wheel
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
        checkScroll();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', checkScroll);

    return () => {
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, children]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const el = containerRef.current;
    if (!el) return;
    setIsDragging(true);
    setStartX(e.pageX - el.offsetLeft);
    setScrollStart(el.scrollLeft);
    dragDistanceRef.current = 0;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const el = containerRef.current;
    if (!el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startX) * 1.3;
    dragDistanceRef.current = Math.abs(x - startX);
    el.scrollLeft = scrollStart - walk;
    checkScroll();
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleClickCapture = (e: React.MouseEvent) => {
    // If the user was dragging the container, prevent clicking on the chip inside
    if (dragDistanceRef.current > 6) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const scrollByAmount = (amount: number) => {
    const el = containerRef.current;
    if (el) {
      el.scrollBy({ left: amount, behavior: 'smooth' });
      setTimeout(checkScroll, 250);
    }
  };

  return (
    <div className={`relative flex items-center gap-1.5 w-full ${className}`}>
      {/* PC Left Arrow Button */}
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount(-220)}
          className="hidden sm:flex shrink-0 w-8 h-8 rounded-full bg-white hover:bg-[#FFEA00] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] items-center justify-center cursor-pointer transition-all z-10"
          title="Geser kategori ke kiri"
          aria-label="Geser kategori ke kiri"
        >
          <ChevronLeft size={16} strokeWidth={2.5} className="text-[#121212]" />
        </button>
      )}

      {/* Main Scrollable Track */}
      <div
        ref={containerRef}
        onScroll={checkScroll}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClickCapture={handleClickCapture}
        className={`flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none no-scrollbar flex-1 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab sm:cursor-default'
        }`}
      >
        {children}
      </div>

      {/* PC Right Arrow Button */}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByAmount(220)}
          className="hidden sm:flex shrink-0 w-8 h-8 rounded-full bg-white hover:bg-[#FFEA00] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] items-center justify-center cursor-pointer transition-all z-10"
          title="Geser kategori ke kanan"
          aria-label="Geser kategori ke kanan"
        >
          <ChevronRight size={16} strokeWidth={2.5} className="text-[#121212]" />
        </button>
      )}
    </div>
  );
};
