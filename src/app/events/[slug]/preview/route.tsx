import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { designs } from "@/lib/posters";
import { lookup } from "@/lib/event-details";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const e = lookup((await params).slug);
  if (!e) return new Response("Event not found", { status: 404 });
  const design = designs[e.art];
  const image = design
    ? null
    : await readFile(process.cwd() + "/public/art/social/" + e.art + ".jpg");
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: "#faf9f6",
        color: "#201d1b",
      }}
    >
      <div
        style={{
          display: "flex",
          width: 600,
          backgroundColor: design?.[0] ?? "#faf9f6",
          ...(image
            ? {
                backgroundImage:
                  "url(data:image/jpeg;base64," +
                  image.toString("base64") +
                  ")",
              }
            : {}),
          backgroundSize: "cover",
          backgroundPosition: "center",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {design && (
          <svg width="540" height="540" viewBox="0 0 200 200">
            {Array.from({ length: 14 }, (_, i) => (
              <ellipse
                key={i}
                fill={design[2]}
                cx="100"
                cy="49"
                rx="12"
                ry="49"
                transform={"rotate(" + (i * 360) / 14 + " 100 100)"}
              />
            ))}
            <circle cx="100" cy="100" r="20" fill={design[1]} />
          </svg>
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: 600,
          padding: 52,
          justifyContent: "center",
        }}
      >
        <div style={{ color: "#c53b16", fontSize: 38 }}>Gadar · Demo</div>
        <div
          style={{
            fontSize: 64,
            marginTop: 36,
            marginBottom: 30,
            lineHeight: 1.05,
          }}
        >
          {e.title}
        </div>
        <div style={{ fontSize: 30 }}>{`${e.when} · ${e.time} WAT`}</div>
        <div style={{ fontSize: 30 }}>{e.city}</div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
