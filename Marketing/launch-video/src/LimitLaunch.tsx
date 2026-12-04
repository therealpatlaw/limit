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
import { DotField, DotTunnel, dotWipe } from "./Dots";
import { font, palette, SAFE_X, FPS, WIDTH, HEIGHT } from "./theme";

export const DURATION = 18 * FPS; // 540 frames

// Scene starts (frames). Every cut is a circle wipe from a dot.
const S_DIAL = 0;    // one dot → the dial → red
const S_CHIME = 90;  // the promise, the chime stops
const S_F1 = 174;    // Singapore limits built in
const S_F2 = 240;    // works offline
const S_F3 = 306;    // set your own limit
const S_OUT = 372;   // dive into the dots → icon → App Store
const HIT = 52;      // frame the dial reaches 90
const WIPE = 12;     // frames a circle wipe takes
const CHIME_WIPE = 42; // the first wipe is slow: a second longer than the rest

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

const musicVolume = (f: number) => {
  const duck = (from: number, to: number) =>
    interpolate(f, [from - 6, from, to, to + 14], [1, 0.3, 0.3, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const chime1 = duck(HIT, HIT + 96);
  const chime2 = duck(S_OUT + 52, S_OUT + 76);
  const fade = interpolate(f, [0, 10, DURATION - 30, DURATION], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return 0.38 * Math.min(chime1, chime2) * fade;
};

const snap = { damping: 18, stiffness: 220 }; // quick, no wobble
const pop = { damping: 11, stiffness: 180 };  // one overshoot

export const LimitLaunch: React.FC = () => (
  <AbsoluteFill style={{ background: palette.cream }}>
    <Sequence from={S_DIAL} durationInFrames={S_CHIME - S_DIAL + CHIME_WIPE} name="Dial">
      <DialScene />
    </Sequence>
    <Sequence from={S_CHIME} durationInFrames={S_F1 - S_CHIME + WIPE} name="Chime">
      <ChimeScene />
    </Sequence>
    <Sequence from={S_F1} durationInFrames={S_F2 - S_F1 + WIPE} name="Feature 1">
      <Feature bg={palette.ink} fg={palette.cream} accent={palette.red} title={["Singapore speed", "limits built in."]} shot="02-driving.png" wipeAt={[WIDTH * 0.5, HEIGHT * 0.56]} shape="circle" backdrop="tunnel" />
    </Sequence>
    <Sequence from={S_F2} durationInFrames={S_F3 - S_F2 + WIPE} name="Feature 2">
      <Feature bg={palette.cream} fg={palette.ink} accent={palette.ink} title={["Works offline.", "Nothing leaves", "your phone."]} shot="05-settings.png" wipeAt={[WIDTH * 0.2, HEIGHT * 0.12]} shape="ring" />
    </Sequence>
    <Sequence from={S_F3} durationInFrames={S_OUT - S_F3 + WIPE} name="Feature 3">
      <Feature bg={palette.yellow} fg={palette.ink} accent={palette.red} title={["Set your own", "limit anywhere."]} shot="01-idle.png" wipeAt={[WIDTH * 0.82, HEIGHT * 0.3]} shape="track" zoomChips />
    </Sequence>
    <Sequence from={S_OUT} durationInFrames={DURATION - S_OUT} name="Outro">
      <Outro />
    </Sequence>

    {/* Music bed, ducked under the chime, out over the last second. */}
    <Audio src={staticFile("music.mp3")} startFrom={27} volume={musicVolume} />
    {/* The app's chime: three strikes a second apart from the moment the dial hits 90. */}
    <Sequence from={HIT}>
      <Audio src={staticFile("chime.wav")} volume={0.7} />
    </Sequence>
    {/* One strike when the outro's dot lands. */}
    <Sequence from={S_OUT + 52}>
      <Audio src={staticFile("chime1.wav")} volume={0.8} />
    </Sequence>
    {/* A soft click on every wipe. */}
    {[S_CHIME, S_OUT].map((f) => (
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
  const speed = interpolate(frame, [8, HIT, 80], [58, 90, 99], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.quad) });
  const over = Math.round(speed) >= 90;
  const label = spring({ frame: frame - HIT, fps, config: pop });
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
          left: 0,
          right: 0,
          bottom: 190,
          borderTop: `2px solid ${palette.hairline}`,
          borderBottom: `2px solid ${palette.hairline}`,
          display: "flex",
          fontFamily: font.display,
          color: palette.ink,
          opacity: textIn,
        }}
      >
        {[["Max", Math.round(speed)], ["Over limit", over ? 1 : 0], ["Alert at", 90]].map(([k, v], i) => (
          <div
            key={String(k)}
            style={{
              flex: 1,
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              padding: "44px 40px",
              borderLeft: i === 0 ? undefined : `2px solid ${palette.hairline}`,
            }}
          >
            <span style={{ fontSize: 30, fontWeight: 500, opacity: 0.55 }}>{k}</span>
            <span style={{ fontSize: 62, fontWeight: 700, letterSpacing: -1, fontVariantNumeric: "tabular-nums" }}>{v}</span>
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
  const wipe = interpolate(frame, [0, CHIME_WIPE], [0, 1], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const speed = interpolate(frame, [36, 64], [99, 84], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const over = speed >= 90;
  const lines = ["Irritating,", "isn't it? 😉"];
  const tail = spring({ frame: frame - 62, fps, config: snap });
  // The dial starts exactly where the last scene left it, so the slow wipe is
  // seamless; once the wipe is done it settles lower to make room for the line.
  const settle = spring({ frame: frame - 28, fps, config: { damping: 16, stiffness: 100 } });
  const dialSize = interpolate(settle, [0, 1], [900, 760]);
  const dialTop = interpolate(settle, [0, 1], [520, 740]);

  return (
    <AbsoluteFill style={{ background: over ? palette.red : palette.cream, ...dotWipe(wipe, WIDTH * 0.5, HEIGHT * 0.42) }}>
      <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: 210 }}>
        {lines.map((line, i) => {
          const s = spring({ frame: frame - 30 - i * 3, fps, config: snap });
          return (
            <div key={line} style={{ ...H1, opacity: s, transform: `translateY(${(1 - s) * 50}px)` }}>
              {line}
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: (WIDTH - dialSize) / 2, top: dialTop }}>
        <Speedo speed={speed} limit={90} size={dialSize} over={over} />
      </div>
      <div style={{ position: "absolute", left: SAFE_X, bottom: 190, ...LABEL, opacity: tail, transform: `translateX(${(1 - tail) * -30}px)` }}>
        Chimes until you slow down.
      </div>
    </AbsoluteFill>
  );
};

/* ---------- 3. Features: a wipe from a dot, a shape, a phone. ---------- */
const PHONE_W = 620;
const PHONE_H = PHONE_W * (2622 / 1206);
const PHONE_LEFT = (WIDTH - PHONE_W) / 2;
const PHONE_TOP = 700;
// Speed chips row in the idle screenshot, in phone pixels (screenshot × 620/1206).
const CHIP_Y = 1049;
const CHIP_XS = [66, 162, 261, 358, 455, 552];
const CHIP_D = 75;
const CHIP_VALUES = [40, 50, 60, 70, 80, 90];

const Feature: React.FC<{
  bg: string;
  fg: string;
  accent: string;
  title: string[];
  shot: string;
  wipeAt: [number, number];
  shape: "circle" | "ring" | "track";
  backdrop?: "grid" | "tunnel";
  zoomChips?: boolean;
}> = ({ bg, fg, accent, title, shot, wipeAt, shape, backdrop = "grid", zoomChips = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wipe = interpolate(frame, [0, WIPE], [0, 1], { extrapolateRight: "clamp" });
  const phone = spring({ frame: frame - 6, fps, config: snap });
  const shapeIn = spring({ frame: frame - 2, fps, config: pop });
  const drift = interpolate(frame, [0, 66], [1, 1.06]);

  // Feature 3: push into the chip row, then step the selection 50 → 60 → 70 → 80.
  const push = zoomChips ? spring({ frame: frame - 18, fps, config: { damping: 18, stiffness: 90 } }) : 0;
  const zoom = 1 + push * 0.88;
  const lift = push * -620;
  const selected = zoomChips ? Math.min(4, 1 + Math.max(0, Math.floor((frame - 30) / 9))) : 1;

  return (
    <AbsoluteFill style={{ background: bg, ...dotWipe(wipe, wipeAt[0], wipeAt[1]) }}>
      {backdrop === "grid" ? (
        <DotField color={fg} opacity={0.14} zoom={drift} origin={[0.5, 0.6]} width={WIDTH} height={HEIGHT} />
      ) : (
        <DotTunnel frame={frame} cx={WIDTH / 2} cy={PHONE_TOP + 560} color={fg} />
      )}

      {shape === "circle" && (
        <div style={{ position: "absolute", left: PHONE_LEFT - 400, top: PHONE_TOP - 120, width: 816, height: 816, borderRadius: "50%", background: accent, transform: `scale(${shapeIn})` }} />
      )}
      {shape === "ring" && (
        <div style={{ position: "absolute", left: PHONE_LEFT + PHONE_W - 330, top: PHONE_TOP - 140, width: 720, height: 720, borderRadius: "50%", border: `80px solid ${accent}`, transform: `scale(${shapeIn})`, opacity: shapeIn }} />
      )}
      {shape === "track" && <RaceTrack frame={frame} drawn={shapeIn} color={accent} opacity={1 - push * 0.6} />}

      <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: 170, opacity: 1 - push * 0.9 }}>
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
          left: PHONE_LEFT,
          top: PHONE_TOP + (1 - phone) * 420 + lift,
          width: PHONE_W,
          height: PHONE_H,
          borderRadius: 86,
          overflow: "hidden",
          background: palette.ink,
          boxShadow: `0 0 0 14px ${palette.ink}, 0 40px 90px rgba(0,0,0,0.35)`,
          transform: `scale(${zoom})`,
          transformOrigin: `313px ${CHIP_Y}px`,
        }}
      >
        <Img src={staticFile(shot)} style={{ width: "100%", height: "100%", display: "block" }} />
        {zoomChips && (
          <div style={{ position: "absolute", left: 516, top: 918, width: 82, height: 56, background: palette.cream, color: palette.ink, fontFamily: font.display, fontWeight: 700, fontSize: 50, letterSpacing: -2, textAlign: "right", lineHeight: "56px" }}>
            {CHIP_VALUES[selected]}
          </div>
        )}
        {zoomChips &&
          CHIP_VALUES.map((v, i) => {
            const on = i === selected;
            const tap = on ? spring({ frame: frame - 30 - (selected - 1) * 9, fps, config: { damping: 10, stiffness: 300 } }) : 1;
            return (
              <div
                key={v}
                style={{
                  position: "absolute",
                  left: CHIP_XS[i] - CHIP_D / 2,
                  top: CHIP_Y - CHIP_D / 2,
                  width: CHIP_D,
                  height: CHIP_D,
                  borderRadius: "50%",
                  boxSizing: "border-box",
                  border: `2px solid ${palette.ink}`,
                  background: on ? palette.ink : palette.cream,
                  color: on ? palette.cream : palette.ink,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: font.display,
                  fontWeight: 700,
                  fontSize: 23,
                  transform: on ? `scale(${1.15 - tap * 0.15})` : undefined,
                }}
              >
                {v}
              </div>
            );
          })}
      </div>
    </AbsoluteFill>
  );
};

/** An S-bend of race track from bottom-left to top-right. It draws itself in,
 *  then its centre line keeps streaming towards the top right. */
const TRACK = "M -140 2000 C 980 1660, -260 960, 1220 -80";
const RaceTrack: React.FC<{ frame: number; drawn: number; color: string; opacity: number }> = ({ frame, drawn, color, opacity }) => (
  <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ position: "absolute", inset: 0, overflow: "visible", opacity }}>
    <path d={TRACK} fill="none" stroke={color} strokeWidth={170} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - drawn} />
    <path d={TRACK} fill="none" stroke={palette.cream} strokeWidth={12} pathLength={48} strokeDasharray="1 1" strokeDashoffset={-frame * 0.11} style={{ opacity: Math.max(0, drawn - 0.6) * 2.5 }} />
  </svg>
);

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
      <div style={{ position: "absolute", left: 0, right: 0, top: 1040, textAlign: "center", ...LABEL, fontSize: 33, letterSpacing: 3.5, color: "rgba(231,227,216,0.6)", opacity: line, transform: `translateY(${(1 - line) * 20}px)` }}>
        Designed to irritate you into safety.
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
