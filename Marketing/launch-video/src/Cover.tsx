import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Speedo } from "./Speedo";
import { font, palette, WIDTH } from "./theme";

/** Reel cover. Instagram shows the middle 4:5 (y 285–1635) in the grid, so
 *  the dial, the wordmark and the line all sit inside that band. */
export const Cover: React.FC<{ variant?: "red" | "cream" }> = ({ variant = "red" }) => {
  const dial = 820;
  const over = variant === "red";
  return (
    <AbsoluteFill style={{ background: over ? palette.red : palette.cream, fontFamily: font.display, color: palette.ink }}>
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", fontSize: 128, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>
        Limit
      </div>
      <div style={{ position: "absolute", top: 478, left: 0, right: 0, textAlign: "center", fontSize: 38, fontWeight: 600, letterSpacing: 7, textTransform: "uppercase" }}>
        {over ? "Slow down" : "Within limit"}
      </div>
      <div style={{ position: "absolute", left: (WIDTH - dial) / 2, top: 560 }}>
        <Speedo speed={over ? 99 : 84} limit={90} size={dial} over={over} />
      </div>
      <div style={{ position: "absolute", top: 1370, left: 60, right: 60, textAlign: "center", fontSize: 92, fontWeight: 700, letterSpacing: -4, lineHeight: 0.98 }}>
        Designed to irritate
        <br />
        you into safety.
      </div>
      <div style={{ position: "absolute", top: 1700, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 28 }}>
        <div style={{ width: 92, height: 92, borderRadius: 22, overflow: "hidden" }}>
          <Img src={staticFile("icon.png")} style={{ width: "100%", height: "100%" }} />
        </div>
        <div style={{ padding: "26px 50px", borderRadius: 999, background: palette.ink, color: palette.cream, fontSize: 40, fontWeight: 700, letterSpacing: -1 }}>
          Free on the App Store
        </div>
      </div>
    </AbsoluteFill>
  );
};
