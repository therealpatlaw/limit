import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";

/** Mock-up of the proposed CarPlay root screen: a CPInformationTemplate
 *  (title, four label/value rows, two actions). Drawn in CarPlay's own dark
 *  look rather than the app's, since templates are styled by the system. */
export const CarPlayMock: React.FC = () => {
  const rows: [string, string][] = [
    ["Speed", "75 km/h"],
    ["Limit", "90 km/h"],
    ["Road", "East Coast Parkway"],
    ["Status", "Within limit"],
  ];
  const font = '-apple-system, "SF Pro Display", "Helvetica Neue", Helvetica, Arial, sans-serif';
  return (
    <AbsoluteFill style={{ background: "#000", fontFamily: font, color: "white" }}>
      {/* sidebar, as CarPlay draws it */}
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 120, background: "#121212", borderRight: "1px solid #2a2a2a" }}>
        <div style={{ margin: "26px auto 0", width: 64, height: 64, borderRadius: 14, overflow: "hidden" }}>
          <Img src={staticFile("icon.png")} style={{ width: "100%", height: "100%" }} />
        </div>
        <div style={{ position: "absolute", bottom: 26, left: 0, right: 0, textAlign: "center", fontSize: 26, color: "#8e8e93" }}>9:41</div>
      </div>
      {/* navigation bar */}
      <div style={{ position: "absolute", left: 120, right: 0, top: 0, height: 100, display: "flex", alignItems: "center", padding: "0 40px", fontSize: 40, fontWeight: 600 }}>
        Limit
      </div>
      {/* information rows */}
      <div style={{ position: "absolute", left: 160, right: 40, top: 120 }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "22px 0", borderBottom: "1px solid #2a2a2a", fontSize: 38 }}>
            <span style={{ color: "#8e8e93" }}>{k}</span>
            <span style={{ fontWeight: 600, color: k === "Status" ? "#34c759" : "white" }}>{v}</span>
          </div>
        ))}
      </div>
      {/* actions */}
      <div style={{ position: "absolute", left: 160, right: 40, bottom: 40, display: "flex", gap: 24 }}>
        {["Set manual limit", "Stop"].map((t) => (
          <div key={t} style={{ flex: 1, textAlign: "center", padding: "24px 0", borderRadius: 18, background: "#1c1c1e", fontSize: 32, fontWeight: 600 }}>
            {t}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
