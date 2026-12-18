"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import Image, { type StaticImageData } from "next/image";
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ScreenshotItem {
  src: StaticImageData;
  title: string;
  caption: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;

function clampZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

export function ScreenshotLightbox({
  open,
  onOpenChange,
  items,
  index,
  onIndexChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: ScreenshotItem[];
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureRef = useRef<
    | {
        mode: "pan";
        pointerId: number;
        startX: number;
        startY: number;
        originX: number;
        originY: number;
      }
    | {
        mode: "pinch";
        startDistance: number;
        startZoom: number;
        startMidX: number;
        startMidY: number;
        originX: number;
        originY: number;
      }
    | null
  >(null);

  const current = items[index];

  const resetView = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setDragging(false);
    pointersRef.current.clear();
    gestureRef.current = null;
  }, []);

  const changeZoom = useCallback((next: number | ((value: number) => number)) => {
    setZoom((previous) => clampZoom(typeof next === "function" ? next(previous) : next));
  }, []);

  const clampOffset = useCallback((x: number, y: number, scale: number) => {
    if (scale <= 1) return { x: 0, y: 0 };
    const image = imageRef.current;
    const viewport = viewportRef.current;
    if (!image || !viewport) return { x, y };

    const maxX = Math.max(0, (image.offsetWidth * scale - viewport.clientWidth) / 2 + 16);
    const maxY = Math.max(0, (image.offsetHeight * scale - viewport.clientHeight) / 2 + 16);

    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y))
    };
  }, []);

  useEffect(() => {
    if (open) resetView();
  }, [open, index, resetView]);

  useEffect(() => {
    if (zoom <= 1) {
      setOffset({ x: 0, y: 0 });
      return;
    }
    setOffset((previous) => clampOffset(previous.x, previous.y, zoom));
  }, [zoom, clampOffset]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onIndexChange((index - 1 + items.length) % items.length);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onIndexChange((index + 1) % items.length);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        changeZoom((value) => value + ZOOM_STEP);
      } else if (event.key === "-") {
        event.preventDefault();
        changeZoom((value) => value - ZOOM_STEP);
      } else if (event.key === "0") {
        event.preventDefault();
        resetView();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, index, items.length, onIndexChange, changeZoom, resetView]);

  useEffect(() => {
    if (!open) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      changeZoom((value) => value + (event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP));
    };

    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", handleWheel);
  }, [open, changeZoom]);

  if (!current) return null;

  const goPrev = () => onIndexChange((index - 1 + items.length) % items.length);
  const goNext = () => onIndexChange((index + 1) % items.length);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button, a")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pointersRef.current.size >= 2) {
      const [first, second] = Array.from(pointersRef.current.values());
      gestureRef.current = {
        mode: "pinch",
        startDistance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
        startZoom: zoom,
        startMidX: (first.x + second.x) / 2,
        startMidY: (first.y + second.y) / 2,
        originX: offset.x,
        originY: offset.y
      };
      setDragging(true);
      return;
    }

    if (zoom > 1) {
      gestureRef.current = {
        mode: "pan",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        originX: offset.x,
        originY: offset.y
      };
      setDragging(true);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const gesture = gestureRef.current;
    if (!gesture) return;

    if (gesture.mode === "pinch") {
      const points = Array.from(pointersRef.current.values());
      if (points.length < 2) return;

      const [first, second] = points;
      const distance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
      const ratio = distance / gesture.startDistance;
      const nextZoom = clampZoom(gesture.startZoom * ratio);
      const midX = (first.x + second.x) / 2;
      const midY = (first.y + second.y) / 2;
      const viewport = viewportRef.current;

      if (!viewport) return;
      const rect = viewport.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const scaleRatio = nextZoom / gesture.startZoom;

      const nextX =
        (midX - centerX) - scaleRatio * (gesture.startMidX - centerX - gesture.originX);
      const nextY =
        (midY - centerY) - scaleRatio * (gesture.startMidY - centerY - gesture.originY);

      setZoom(nextZoom);
      setOffset(clampOffset(nextX, nextY, nextZoom));
      return;
    }

    if (gesture.pointerId !== event.pointerId) return;

    const nextX = gesture.originX + event.clientX - gesture.startX;
    const nextY = gesture.originY + event.clientY - gesture.startY;
    setOffset(clampOffset(nextX, nextY, zoom));
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (pointersRef.current.size === 0) {
      gestureRef.current = null;
      setDragging(false);
      return;
    }

    const gesture = gestureRef.current;
    if (!gesture) return;

    if (gesture.mode === "pinch") {
      if (pointersRef.current.size === 1 && zoom > 1) {
        const [pointerId, point] = Array.from(pointersRef.current.entries())[0];
        gestureRef.current = {
          mode: "pan",
          pointerId,
          startX: point.x,
          startY: point.y,
          originX: offset.x,
          originY: offset.y
        };
        return;
      }

      gestureRef.current = null;
      setDragging(false);
      return;
    }

    if (gesture.pointerId === event.pointerId) {
      gestureRef.current = null;
      setDragging(false);
    }
  };

  const handleDoubleClick = () => {
    if (zoom > 1) {
      resetView();
    } else {
      changeZoom(2);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 bg-slate-950/95 p-0 text-white shadow-none backdrop-blur-sm sm:max-w-none"
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="min-w-0 text-left">
            <DialogTitle className="truncate text-base font-semibold text-white sm:text-lg">
              {current.title}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Pratinjau besar {current.title}. {current.caption}
            </DialogDescription>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs tabular-nums text-white/60">
              {index + 1} / {items.length}
            </span>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup pratinjau"
                className="h-9 w-9 rounded-full text-white hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </Button>
            </DialogClose>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black/30">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={handleDoubleClick}
            className={cn(
              "absolute inset-0 flex touch-none items-center justify-center overflow-hidden p-4 select-none sm:px-20",
              zoom > 1
                ? dragging
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : "cursor-zoom-in"
            )}
          >
            <div
              className={cn(
                "will-change-transform",
                dragging ? "" : "transition-transform duration-200 ease-out"
              )}
              style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})` }}
            >
              <Image
                ref={imageRef}
                src={current.src}
                alt={current.title}
                priority
                draggable={false}
                className="h-auto max-h-[calc(100dvh-13rem)] w-auto max-w-[calc(100vw-5.5rem)] rounded-xl object-contain shadow-2xl sm:max-w-[calc(100vw-12rem)]"
              />
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={goPrev}
            aria-label="Screenshot sebelumnya"
            className="absolute top-1/2 left-2 z-10 h-10 w-10 -translate-y-1/2 rounded-full border-white/15 bg-slate-900/80 text-white shadow-lg hover:bg-slate-800 hover:text-white sm:left-4"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={goNext}
            aria-label="Screenshot berikutnya"
            className="absolute top-1/2 right-2 z-10 h-10 w-10 -translate-y-1/2 rounded-full border-white/15 bg-slate-900/80 text-white shadow-lg hover:bg-slate-800 hover:text-white sm:right-4"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        <div className="border-t border-white/10 px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="order-2 min-w-0 sm:order-1">
              <p className="text-xs text-white/75 sm:text-sm">{current.caption}</p>
              <p className="mt-0.5 text-[11px] text-white/45 sm:hidden">
                Cubit untuk zoom, seret gambar untuk menggeser
              </p>
              <p className="mt-0.5 hidden text-[11px] text-white/45 sm:block">
                Gulir, cubit, atau klik dua kali untuk zoom. Seret gambar untuk menggeser
              </p>
            </div>

            <div className="order-1 flex items-center justify-center gap-1 self-center rounded-full border border-white/10 bg-white/5 p-1 sm:order-2 sm:self-auto">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => changeZoom((value) => value - ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Perkecil"
                className="rounded-full text-white hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="min-w-12 text-center text-xs font-medium tabular-nums text-white/85">
                {Math.round(zoom * 100)}%
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => changeZoom((value) => value + ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Perbesar"
                className="rounded-full text-white hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </Button>
              <div className="mx-1 h-4 w-px bg-white/15" />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={resetView}
                disabled={zoom === 1 && offset.x === 0 && offset.y === 0}
                aria-label="Reset zoom"
                className="rounded-full text-white hover:bg-white/10 hover:text-white disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
