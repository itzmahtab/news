import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

export function ogCard({
  eyebrow,
  title,
  footer,
  color = "#0f1729",
}: {
  eyebrow: string;
  title: string;
  footer: string;
  color?: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: `linear-gradient(135deg, ${color} 0%, #0f1729 100%)`,
          color: "#f6f7f5",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30 }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: "#e8a33d" }} />
          <span style={{ fontWeight: 700 }}>Signal</span>
          <span style={{ opacity: 0.6 }}>· {eyebrow}</span>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: title.length > 70 ? 56 : 68,
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: -1,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", fontSize: 26, opacity: 0.75 }}>{footer}</div>
      </div>
    ),
    ogSize,
  );
}
