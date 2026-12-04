import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { Speedo } from "./Speedo";
import { DotField, dotWipe } from "./Dots";
import { font, palette, SAFE_X, FPS, WIDTH, HEIGHT } from "./theme";

export const DURATION = 15 * FPS; // 450 frames

// Scene starts (frames). Every cut is a circle wipe from a dot.
const S_DIAL = 0;    // one dot → the dial → red
const S_CHIME = 78;  // the promise, the chime stops
const S_F1 = 132;    // Singapore limits built in
const S_F2 = 186;    // works offline
const S_F3 = 240;    // set your own limit
const S_OUT = 294;   // dive into the dots → icon → App Store
const WIPE = 12;     // frames a circle wipe takes

const H1: React.CSSProperties = {
  fontFamily: font.display,
  fontWeight: 700,
  fontSize: 118,
  lineHeight: 0.96,
  letterSpacing: -5,
  color: palette.ink,
};
const LABEL: React.CSSProperties = {
  fontFamily: font.display,
  fontWeight: 600,
  fontSize: 38,
  letterSpacing: 6,
  textTransform: "uppercase",
  color: palette.ink,
};

const snap = { damping: 18, stiffness: 220 }; // quick, no wobble
const pop = { damping: 11, stiffness: 180 };  // one overshoot

export const LimitLaunch: React.FC = () => (
  <AbsoluteFill style={{ background: palette.cream }}>
    <Sequence from={S_DIAL} durationInFrames={S_CHIME - S_DIAL + WIPE} name="Dial">
      <DialScene />
    </Sequence>
    <Sequence from={S_CHIME} durationInFrames={S_F1 - S_CHIME + WIPE} name="Chime">
      <ChimeScene />
    </Sequence>
    <Sequence from={S_F1} durationInFrames={S_F2 - S_F1 + WIPE} name="Feature 1">
      <Feature bg={palette.ink} fg={palette.cream} accent={palette.red} title={["Singapore limits", "built in."]} shot="02-driving.png" wipeAt={[WIDTH * 0.5, HEIGHT * 0.56]} shape="circle" />
    </Sequence>
    <Sequence from={S_F2} durationInFrames={S_F3 - S_F2 + WIPE} name="Feature 2">
      <Feature bg={palette.cream} fg={palette.ink} accent={palette.ink} title={["Works offline.", "Nothing leaves", "your phone."]} shot="05-settings.png" wipeAt={[WIDTH * 0.2, HEIGHT * 0.12]} shape="arc" />
    </Sequence>
    <Sequence from={S_F3} durationInFrames={S_OUT - S_F3 + WIPE} name="Feature 3">
      <Feature bg={palette.yellow} fg={palette.ink} accent={palette.red} title={["Set your own", "limit anywhere."]} shot="01-idle.png" wipeAt={[WIDTH * 0.82, HEIGHT * 0.3]} shape="bar" />
    </Sequence>
    <Sequence from={S_OUT} durationInFrames={DURATION - S_OUT} name="Outro">
      <Outro />
    </Sequence>

    {/* The app's chime: three strikes a second apart from the moment the dial hits 90. */}
    <Sequence from={44}>
      <Audio src={staticFile("chime.wav")} volume={0.7} />
    </Sequence>
    {/* One strike when the outro's dot lands. */}
    <Sequence from={S_OUT + 52}>
      <Audio src={staticFile("chime1.wav")} volume={0.8} />
    </Sequence>
    {/* A soft click on every wipe. */}
    {[S_CHIME, S_F1, S_F2, S_F3, S_OUT].map((f) => (
      <Sequence key={f} from={f} durationInFrames={6}>
        <Audio src={staticFile("click.wav")} volume={0.5} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

/* ---------- 1. One dot. Pull back: it is the dial. It climbs. Red. ---------- */
const DialScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Camera starts inside the top dot of the ring and pulls back fast.
  const zoom = interpolate(frame, [0, 26], [9, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const speed = interpolate(frame, [8, 44, 70], [58, 90, 99], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const over = Math.round(speed) >= 90;
  const label = spring({ frame: frame - 44, fps, config: pop });
  const textIn = interpolate(frame, [22, 32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const size = 900;
  const dialTop = 520;
  // the ring's top dot, in frame coordinates: zoom origin
  const ox = WIDTH / 2;
  const oy = dialTop + size * 0.06;

  return (
    <AbsoluteFill style={{ background: over ? palette.red : palette.cream }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: `${ox}px ${oy}px`,
        }}
      >
        <div style={{ position: "absolute", left: (WIDTH - size) / 2, top: dialTop }}>
          <Speedo speed={speed} limit={90} size={size} over={over} />
        </div>
      </div>
      <div style={{ position: "absolute", left: SAFE_X, top: 150, ...H1, fontSize: 96, opacity: textIn }}>
        Limit
      </div>
      <div
        style={{
          position: "absolute",
          left: SAFE_X,
          top: 270,
          ...LABEL,
          opacity: over ? label : textIn,
          transform: over ? `scale(${0.8 + label * 0.2})` : undefined,
          transformOrigin: "left center",
        }}
      >
        {over ? "Slow down" : "Within limit"}
      </div>
      <div
        style={{
          position: "absolute",
          left: SAFE_X,
          right: SAFE_X,
          bottom: 190,
          borderTop: `2px solid ${palette.hairline}`,
          paddingTop: 34,
          display: "flex",
          justifyContent: "space-between",
          fontFamily: font.display,
          color: palette.ink,
          opacity: textIn,
        }}
      >
        {[["Max", Math.round(speed)], ["Over limit", over ? 1 : 0], ["Alert at", 90]].map(([k, v]) => (
          <div key={String(k)} style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span style={{ fontSize: 30, fontWeight: 500, opacity: 0.55 }}>{k}</span>
            <span style={{ fontSize: 58, fontWeight: 700, letterSpacing: -2, fontVariantNumeric: "tabular-nums" }}>{v}</span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 2. The promise. The number falls, the red clears. ---------- */
const ChimeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wipe = interpolate(frame, [0, WIPE], [0, 1], { extrapolateRight: "clamp" });
  const speed = interpolate(frame, [14, 40], [99, 84], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const over = speed >= 90;
  const lines = ["It chimes", "until you", "slow down."];
  const tail = spring({ frame: frame - 40, fps, config: snap });

  return (
    <AbsoluteFill style={{ background: over ? palette.red : palette.cream, ...dotWipe(wipe, WIDTH * 0.5, HEIGHT * 0.42) }}>
      <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: 210 }}>
        {lines.map((line, i) => {
          const s = spring({ frame: frame - 4 - i * 3, fps, config: snap });
          return (
            <div key={line} style={{ ...H1, opacity: s, transform: `translateY(${(1 - s) * 50}px)` }}>
              {line}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: (WIDTH - 760) / 2, top: 740 }}>
        <Speedo speed={speed} limit={90} size={760} over={over} />
      </div>
      <div style={{ position: "absolute", left: SAFE_X, bottom: 190, ...LABEL, opacity: tail, transform: `translateX(${(1 - tail) * -30}px)` }}>
        Chime stops. Drive on.
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 3. Features: a wipe from a dot, a shape, a phone. ---------- */
const Feature: React.FC<{
  bg: string;
  fg: string;
  accent: string;
  title: string[];
  shot: string;
  wipeAt: [number, number];
  shape: "circle" | "arc" | "bar";
}> = ({ bg, fg, accent, title, shot, wipeAt, shape }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wipe = interpolate(frame, [0, WIPE], [0, 1], { extrapolateRight: "clamp" });
  const phone = spring({ frame: frame - 6, fps, config: snap });
  const shapeIn = spring({ frame: frame - 2, fps, config: pop });
  const drift = interpolate(frame, [0, 66], [1, 1.06]); // slow push-in on the dots
  const phoneW = 620;
  const phoneH = phoneW * (2622 / 1206);
  const phoneLeft = (WIDTH - phoneW) / 2;
  const phoneTop = 700;

  return (
    <AbsoluteFill style={{ background: bg, ...dotWipe(wipe, wipeAt[0], wipeAt[1]) }}>
      <DotField color={fg} opacity={0.14} zoom={drift} origin={[0.5, 0.6]} width={WIDTH} height={HEIGHT} />

      {shape === "circle" && (
        <div style={{ position: "absolute", left: phoneLeft - 320, top: phoneTop - 60, width: 680, height: 680, borderRadius: "50%", background: accent, transform: `scale(${shapeIn})` }} />
      )}
      {shape === "arc" && (
        <div style={{ position: "absolute", left: phoneLeft + phoneW - 330, top: phoneTop - 140, width: 720, height: 720, borderRadius: "50%", border: `80px solid ${accent}`, borderLeftColor: "transparent", borderBottomColor: "transparent", transform: `rotate(${-45 + (1 - shapeIn) * 90}deg)`, opacity: shapeIn }} />
      )}
      {shape === "bar" && (
        <div style={{ position: "absolute", left: 0, top: phoneTop + 300, width: WIDTH * shapeIn, height: 150, background: accent }} />
      )}

      <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: 170 }}>
        {title.map((line, i) => {
          const s = spring({ frame: frame - 3 - i * 3, fps, config: snap });
          return (
            <div key={line} style={{ ...H1, fontSize: 104, color: fg, opacity: s, transform: `translateY(${(1 - s) * 50}px)` }}>
              {line}
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          left: phoneLeft,
          top: phoneTop + (1 - phone) * 420,
          width: phoneW,
          height: phoneH,
          borderRadius: 86,
          overflow: "hidden",
          background: palette.ink,
          boxShadow: `0 0 0 14px ${palette.ink}, 0 40px 90px rgba(0,0,0,0.35)`,
        }}
      >
        <Img src={staticFile(shot)} style={{ width: "100%", height: "100%", display: "block" }} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 4. Outro: dive into the dots, one turns red, it becomes the icon. ---------- */
const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wipe = interpolate(frame, [0, WIPE], [0, 1], { extrapolateRight: "clamp" });
  const cx = WIDTH / 2;
  const cy = HEIGHT * 0.42;

  // 0–52: the camera dives into the centre dot of the field.
  const dive = interpolate(frame, [8, 52], [1, 14], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const fieldFade = interpolate(frame, [40, 52], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 52: the dot lands, red, and pulses once with the chime.
  const land = spring({ frame: frame - 52, fps, config: { damping: 9, stiffness: 200 } });
  const pulse = interpolate(frame, [52, 58, 70], [1, 1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 74: the dot squares off into the app icon.
  const morph = spring({ frame: frame - 74, fps, config: { damping: 14, stiffness: 150 } });
  const dotSize = 180 * land * pulse;
  const iconSize = interpolate(morph, [0, 1], [dotSize, 380]);
  const radius = interpolate(morph, [0, 1], [50, 22]); // percent

  // 90+: the wordmark slams in, then the line, then the button.
  const word = spring({ frame: frame - 90, fps, config: { damping: 13, stiffness: 240 } });
  const line = spring({ frame: frame - 104, fps, config: snap });
  const pill = spring({ frame: frame - 116, fps, config: pop });
  const iconY = interpolate(morph, [0, 1], [cy, 470]);

  return (
    <AbsoluteFill style={{ background: palette.ink, ...dotWipe(wipe, cx, cy) }}>
      <DotField color={palette.cream} opacity={0.5 * fieldFade} zoom={dive} origin={[0.5, 0.5]} rows={19} gap={120} dot={18} width={WIDTH} height={cy * 2} />

      {/* the one dot we dived into */}
      <div
        style={{
          position: "absolute",
          left: cx - iconSize / 2,
          top: iconY - iconSize / 2,
          width: iconSize,
          height: iconSize,
          borderRadius: `${radius}%`,
          background: palette.red,
          overflow: "hidden",
          boxShadow: morph > 0.5 ? "0 40px 120px rgba(227,38,43,0.35)" : undefined,
        }}
      >
        <Img src={staticFile("icon.png")} style={{ width: "100%", height: "100%", display: "block", opacity: morph }} />
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 740,
          textAlign: "center",
          ...H1,
          fontSize: 240,
          letterSpacing: -12,
          color: palette.cream,
          opacity: word,
          transform: `scale(${1.6 - word * 0.6})`,
        }}
      >
        Limit
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1040, textAlign: "center", ...LABEL, color: "rgba(231,227,216,0.6)", opacity: line, transform: `translateY(${(1 - line) * 20}px)` }}>
        Speed limit alerts for Singapore
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1200, display: "flex", justifyContent: "center", opacity: pill, transform: `scale(${0.8 + pill * 0.2})` }}>
        <div style={{ padding: "34px 64px", borderRadius: 999, background: palette.cream, color: palette.ink, fontFamily: font.display, fontWeight: 700, fontSize: 46, letterSpacing: -1 }}>
          Free on the App Store
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, textAlign: "center", fontFamily: font.display, fontSize: 30, color: "rgba(231,227,216,0.4)", opacity: pill }}>
        Requires iOS 17 or later
      </div>
    </AbsoluteFill>
  );
};
