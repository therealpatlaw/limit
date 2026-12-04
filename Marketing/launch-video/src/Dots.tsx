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

/** Tunnel vision: rings of dots stream outward from a vanishing point and
 *  speed up as they come, so the viewer feels like they are driving too fast. */
export const DotTunnel: React.FC<{
  frame: number;
  cx: number;
  cy: number;
  color: string;
  rings?: number;
  perRing?: number;
  speed?: number; // ring cycles per frame
  maxR?: number;
}> = ({ frame, cx, cy, color, rings = 9, perRing = 18, speed = 0.014, maxR = 1500 }) => {
  const dots: React.ReactNode[] = [];
  for (let r = 0; r < rings; r++) {
    // 0 at the vanishing point, 1 at the edge; wraps so rings keep coming
    const t = ((frame * speed + r / rings) % 1 + 1) % 1;
    const radius = t * t * maxR;
    const size = 6 + t * t * 30;
    const alpha = Math.min(1, t * 1.6) * 0.5;
    for (let d = 0; d < perRing; d++) {
      const a = (d / perRing) * Math.PI * 2 + (r % 2) * (Math.PI / perRing);
      dots.push(
        <div
          key={`${r}-${d}`}
          style={{
            position: "absolute",
            left: cx + Math.cos(a) * radius - size / 2,
            top: cy + Math.sin(a) * radius - size / 2,
            width: size,
            height: size,
            borderRadius: "50%",
            background: color,
            opacity: alpha,
          }}
        />,
      );
    }
  }
  return <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{dots}</div>;
};
