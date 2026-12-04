import React from "react";

/** A field of dots, the Bauhaus device the whole reel is built on.
 *  `zoom` scales the field around `origin` (fractions of the frame), so a
 *  camera can push into a single dot or pull back to reveal the grid. */
export const DotField: React.FC<{
  cols?: number;
  rows?: number;
  gap?: number;
  dot?: number;
  color: string;
  zoom?: number;
  origin?: [number, number];
  opacity?: number;
  width: number;
  height: number;
}> = ({ cols = 9, rows = 16, gap = 120, dot = 18, color, zoom = 1, origin = [0.5, 0.5], opacity = 1, width, height }) => {
  const gridW = (cols - 1) * gap;
  const gridH = (rows - 1) * gap;
  const left = (width - gridW) / 2;
  const top = (height - gridH) / 2;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transform: `scale(${zoom})`,
        transformOrigin: `${origin[0] * 100}% ${origin[1] * 100}%`,
        opacity,
      }}
    >
      {Array.from({ length: cols * rows }).map((_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: left + c * gap - dot / 2,
              top: top + r * gap - dot / 2,
              width: dot,
              height: dot,
              borderRadius: "50%",
              background: color,
            }}
          />
        );
      })}
    </div>
  );
};

/** A circle wipe: the scene is revealed from a point, like one dot growing
 *  until it is the whole screen. */
export const dotWipe = (progress: number, x: number, y: number): React.CSSProperties => ({
  clipPath: `circle(${Math.max(0, progress) * 2300}px at ${x}px ${y}px)`,
});
