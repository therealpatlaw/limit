import React from "react";
import { palette, font } from "./theme";

/** The app's dial: a black disc with the speed, a dotted ring that fills as
 *  you approach the limit, and the posted-limit sign pinned bottom-left. */
export const Speedo: React.FC<{
  speed: number;
  limit: number;
  size: number;
  over: boolean;
}> = ({ speed, limit, size, over }) => {
  const disc = size * 0.62;
  const ringR = size * 0.44;
  const dots = 44;
  const arcStart = 135; // degrees, clockwise from +x; gap at the bottom
  const arcSpan = 270;
  const max = limit * 1.2;
  const filled = Math.round(Math.min(1, speed / max) * dots);
  const limitIndex = Math.round((limit / max) * dots);

  return (
    <div style={{ position: "relative", width: size, height: size }}>
      {Array.from({ length: dots }).map((_, i) => {
        const a = ((arcStart + (arcSpan * i) / (dots - 1)) * Math.PI) / 180;
        const x = size / 2 + Math.cos(a) * ringR;
        const y = size / 2 + Math.sin(a) * ringR;
        const isLimit = i === limitIndex;
        const on = i < filled;
        const color = isLimit
          ? over
            ? "rgba(255,255,255,0.9)"
            : "rgba(227,38,43,0.8)"
          : on
            ? palette.ink
            : over
              ? "rgba(18,18,18,0.3)"
              : palette.hairline;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - size * 0.014,
              top: y - size * 0.014,
              width: size * 0.028,
              height: size * 0.028,
              borderRadius: "50%",
              background: color,
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          left: (size - disc) / 2,
          top: (size - disc) / 2,
          width: disc,
          height: disc,
          borderRadius: "50%",
          background: palette.ink,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: palette.cream,
          fontFamily: font.display,
        }}
      >
        <div
          style={{
            fontSize: disc * 0.46,
            fontWeight: 700,
            letterSpacing: -disc * 0.004,
            lineHeight: 1,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {Math.round(speed)}
        </div>
        <div
          style={{
            fontSize: disc * 0.1,
            fontWeight: 500,
            color: "rgba(231,227,216,0.6)",
            marginTop: disc * 0.04,
          }}
        >
          km/h
        </div>
      </div>
      <LimitSign
        value={limit}
        size={size * 0.24}
        style={{
          position: "absolute",
          left: size * 0.12,
          top: size * 0.6,
        }}
      />
    </div>
  );
};

export const LimitSign: React.FC<{
  value: number;
  size: number;
  style?: React.CSSProperties;
}> = ({ value, size, style }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: "white",
      boxShadow: `0 0 0 ${size * 0.03}px ${palette.cream}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      ...style,
    }}
  >
    <div
      style={{
        width: size * 0.86,
        height: size * 0.86,
        borderRadius: "50%",
        border: `${size * 0.11}px solid ${palette.red}`,
        background: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: font.display,
        fontWeight: 700,
        fontSize: size * 0.34,
        color: palette.ink,
        letterSpacing: -size * 0.01,
      }}
    >
      {value}
    </div>
  </div>
);
