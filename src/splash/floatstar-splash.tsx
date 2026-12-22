"use client";

import * as React from "react";
import { createSplashPalette } from "./lib/color";
import { buildStarPoints } from "./lib/geometry";

function svgNumber(value: number) {
  return value.toFixed(3);
}

export function FloatstarSplash({ color = "#38bdf8" }: { color?: string }) {
  const stars = React.useMemo(() => buildStarPoints(121, 90), []);
  const palette = React.useMemo(() => createSplashPalette(color), [color]);

  return (
    <div className="absolute inset-0">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <rect width="100" height="100" fill={`rgb(${palette.deep})`} />
        {stars.map((point, index) => (
          <g
            key={`starfield-star-${index}`}
            style={{ animation: `sparkTwinkle ${point.period}s linear ${-point.delay}s infinite` }}
          >
            <circle
              cx={svgNumber(point.x)}
              cy={svgNumber(point.y)}
              r={svgNumber(point.r)}
              fill={`rgb(${palette.highlight})`}
              opacity={svgNumber(point.peak)}
            />
          </g>
        ))}
        <style>{`
          @keyframes sparkTwinkle {
            0%, 100% { opacity: 0.08; transform: scale(0.96); }
            18% { opacity: 0.95; transform: scale(1); }
            42% { opacity: 0.35; transform: scale(0.99); }
            68% { opacity: 0.8; transform: scale(1.03); }
          }
        `}</style>
      </svg>
    </div>
  );
}
