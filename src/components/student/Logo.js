"use client";

import { useEffect, useRef, useState } from "react";
import { GraduationCap } from "lucide-react";

export default function Logo({ size = 36 }) {
  const [ok, setOk] = useState(false);
  const imgRef = useRef(null);

  // Show the image only after it has really loaded; otherwise show the icon.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) setOk(true);
  }, []);

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      {!ok && (
        <span
          className="absolute inset-0 rounded-lg bg-black text-white flex items-center justify-center"
        >
          <GraduationCap size={size * 0.55} />
        </span>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src="/logo.png"
        alt="College logo"
        onLoad={() => setOk(true)}
        onError={() => setOk(false)}
        className={ok ? "object-contain w-full h-full" : "hidden"}
      />
    </span>
  );
}