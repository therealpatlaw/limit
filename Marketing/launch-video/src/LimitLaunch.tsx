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
import { font, palette, SAFE_X, FPS } from "./theme";

export const DURATION = 15 * FPS; // 450 frames

// Scene boundaries (frames)
const S1 = 0; // the dial climbs, crosses 90, the screen turns red
const S2 = 105; // "It chimes until you slow down."
const S3 = 195; // three feature screens
const S4 = 345; // icon + App Store close

const H1: React.CSSProperties = {
  fontFamily: font.display,
  fontWeight: 700,
  fontSize: 112,
  lineHeight: 0.98,
  letterSpacing: -4,
  color: palette.ink,
};
const LABEL: React.CSSProperties = {
  fontFamily: font.display,
  fontWeight: 600,
  fontSize: 40,
  letterSpacing: 6,
  textTransform: "uppercase",
  color: palette.ink,
};

export const LimitLaunch: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: palette.cream }}>
      <Sequence from={S1} durationInFrames={S2 - S1 + 12} name="Dial">
        <DialScene />
      </Sequence>
      <Sequence from={S2} durationInFrames={S3 - S2} name="Chime">
        <ChimeScene />
      </Sequence>
      <Sequence from={S3} durationInFrames={S4 - S3} name="Features">
        <FeatureScene />
      </Sequence>
      <Sequence from={S4} durationInFrames={DURATION - S4} name="Close">
        <CloseScene />
      </Sequence>

      {/* The app's own chime: three strikes a second apart, starting when the dial crosses 90. */}
      <Sequence from={64}>
        <Audio src={staticFile("chime.wav")} volume={0.7} />
      </Sequence>
      {[S2, S3, S3 + 50, S3 + 100, S4].map((f) => (
        <Sequence key={f} from={f} durationInFrames={10}>
          <Audio src={staticFile("tick.wav")} volume={0.35} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

/* ---------- Scene 1: the dial climbs past the limit ---------- */
const DialScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const speed = interpolate(frame, [0, 66, 100], [58, 90, 99], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });
  const over = Math.round(speed) >= 90;
  const flash = over ? interpolate(frame, [64, 70], [0, 1], { extrapolateRight: "clamp" }) : 0;
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 90 } });
  const wordmark = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const label = spring({ frame: frame - 64, fps, config: { damping: 12, stiffness: 160 } });

  return (
    <AbsoluteFill style={{ background: over ? palette.red : palette.cream }}>
      <div
        style={{
          position: "absolute",
          left: SAFE_X,
          top: 150,
          ...H1,
          fontSize: 96,
          opacity: wordmark,
          transform: `translateY(${(1 - wordmark) * 20}px)`,
        }}
      >
        Limit
      </div>
      <div
        style={{
          position: "absolute",
          left: SAFE_X,
          top: 270,
          ...LABEL,
          opacity: over ? label : interpolate(frame, [10, 24], [0, 1], { extrapolateRight: "clamp" }),
          transform: over ? `scale(${0.9 + label * 0.1})` : undefined,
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
          top: 520,
          display: "flex",
          justifyContent: "center",
          transform: `scale(${0.85 + enter * 0.15}) ${over ? `scale(${1 + flash * 0.03})` : ""}`,
          opacity: enter,
        }}
      >
        <Speedo speed={speed} limit={90} size={900} over={over} />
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
          opacity: interpolate(frame, [20, 36], [0, 1], { extrapolateRight: "clamp" }),
        }}
      >
        {[
          ["Max", Math.round(speed)],
          ["Over limit", over ? 1 : 0],
          ["Alert at", 90],
        ].map(([k, v]) => (
          <div key={String(k)} style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span style={{ fontSize: 30, fontWeight: 500, opacity: 0.55 }}>{k}</span>
            <span style={{ fontSize: 58, fontWeight: 700, letterSpacing: -2, fontVariantNumeric: "tabular-nums" }}>
              {v}
            </span>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Scene 2: the promise ---------- */
const ChimeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // The number falls back under 90 and the red clears: the chime stops.
  const speed = interpolate(frame, [20, 70], [99, 84], { extrapolateRight: "clamp", extrapolateLeft: "clamp", easing: Easing.inOut(Easing.cubic) });
  const over = speed >= 90;
  const line1 = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const line2 = spring({ frame: frame - 8, fps, config: { damping: 14, stiffness: 120 } });
  const wipe = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: over ? palette.red : palette.cream }}>
      <div
        style={{
          position: "absolute",
          left: SAFE_X,
          right: SAFE_X,
          top: 230,
        }}
      >
        <div style={{ ...H1, opacity: line1, transform: `translateY(${(1 - line1) * 40}px)` }}>
          It chimes
        </div>
        <div style={{ ...H1, opacity: line2, transform: `translateY(${(1 - line2) * 40}px)` }}>
          until you
        </div>
        <div style={{ ...H1, opacity: line2, transform: `translateY(${(1 - line2) * 40}px)` }}>
          slow down.
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 760,
          display: "flex",
          justifyContent: "center",
          opacity: wipe,
        }}
      >
        <Speedo speed={speed} limit={90} size={760} over={over} />
      </div>
      <div
        style={{
          position: "absolute",
          left: SAFE_X,
          bottom: 190,
          ...LABEL,
          opacity: interpolate(frame, [64, 76], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        Chime stops. Drive on.
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Scene 3: three screens ---------- */
const features: { title: string[]; shot: string }[] = [
  { title: ["Singapore limits", "built in."], shot: "02-driving.png" },
  { title: ["Works offline.", "Nothing leaves", "your phone."], shot: "05-settings.png" },
  { title: ["Set your own limit", "anywhere else."], shot: "01-idle.png" },
];

const FeatureScene: React.FC = () => {
  const frame = useCurrentFrame();
  const per = 50;
  const index = Math.min(features.length - 1, Math.floor(frame / per));
  const local = frame - index * per;
  return (
    <AbsoluteFill style={{ background: palette.cream }}>
      <Feature key={index} {...features[index]} local={local} n={index + 1} />
    </AbsoluteFill>
  );
};

const Feature: React.FC<{ title: string[]; shot: string; local: number; n: number }> = ({ title, shot, local, n }) => {
  const { fps } = useVideoConfig();
  const t = spring({ frame: local, fps, config: { damping: 16, stiffness: 110 } });
  const phoneW = 640;
  const phoneH = phoneW * (2622 / 1206);
  return (
    <>
      <div style={{ position: "absolute", left: SAFE_X, top: 150, ...LABEL, opacity: t }}>
        {`0${n}`}
      </div>
      <div style={{ position: "absolute", left: SAFE_X, right: SAFE_X, top: 230 }}>
        {title.map((line, i) => (
          <div
            key={line}
            style={{
              ...H1,
              fontSize: 100,
              opacity: spring({ frame: local - i * 4, fps, config: { damping: 14, stiffness: 120 } }),
              transform: `translateY(${(1 - spring({ frame: local - i * 4, fps, config: { damping: 14, stiffness: 120 } })) * 40}px)`,
            }}
          >
            {line}
          </div>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: (1080 - phoneW) / 2,
          top: 680 + (1 - t) * 260,
          width: phoneW,
          height: phoneH,
          borderRadius: 88,
          overflow: "hidden",
          background: palette.ink,
          boxShadow: `0 0 0 14px ${palette.ink}`,
          opacity: t,
        }}
      >
        <Img src={staticFile(shot)} style={{ width: "100%", height: "100%", display: "block" }} />
      </div>
    </>
  );
};

/* ---------- Scene 4: close ---------- */
const CloseScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const icon = spring({ frame, fps, config: { damping: 12, stiffness: 110 } });
  const text = spring({ frame: frame - 10, fps, config: { damping: 14, stiffness: 120 } });
  const pill = spring({ frame: frame - 20, fps, config: { damping: 14, stiffness: 120 } });
  return (
    <AbsoluteFill style={{ background: palette.ink, alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 420,
          width: 360,
          height: 360,
          borderRadius: 84,
          overflow: "hidden",
          transform: `scale(${icon})`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
        }}
      >
        <Img src={staticFile("icon.png")} style={{ width: "100%", height: "100%" }} />
      </div>
      <div
        style={{
          position: "absolute",
          top: 860,
          ...H1,
          fontSize: 150,
          letterSpacing: -6,
          color: palette.cream,
          opacity: text,
          transform: `translateY(${(1 - text) * 30}px)`,
        }}
      >
        Limit
      </div>
      <div
        style={{
          position: "absolute",
          top: 1040,
          ...LABEL,
          color: "rgba(231,227,216,0.6)",
          opacity: text,
        }}
      >
        Speed limit alerts for Singapore
      </div>
      <div
        style={{
          position: "absolute",
          top: 1230,
          padding: "34px 64px",
          borderRadius: 999,
          background: palette.cream,
          color: palette.ink,
          fontFamily: font.display,
          fontWeight: 700,
          fontSize: 46,
          letterSpacing: -1,
          opacity: pill,
          transform: `scale(${0.9 + pill * 0.1})`,
        }}
      >
        Free on the App Store
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 150,
          fontFamily: font.display,
          fontSize: 32,
          color: "rgba(231,227,216,0.45)",
          opacity: pill,
        }}
      >
        Requires iOS 17 or later
      </div>
    </AbsoluteFill>
  );
};
