import { ImageResponse } from "next/og";

export async function GET(request) {
  const raw = Number(new URL(request.url).searchParams.get("size"));
  const size = [180, 192, 512].includes(raw) ? raw : 512;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#000000",
          color: "#ffffff",
          fontSize: size * 0.28,
          fontWeight: 700,
          letterSpacing: size * 0.01,
        }}
      >
        TMAS
      </div>
    ),
    { width: size, height: size }
  );
}