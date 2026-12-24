import React from "react";

// Small vector objects share a light source, with the left face in shade.
const finishes = {
  Queue: ["#cbd59c", "#94ae48", "#62732b"],
  Frontend: ["#9cbaff", "#527cea", "#2d4bb4"],
  Backend: ["#c1b9ff", "#8d7af3", "#5841be"],
  Database: ["#86e3c4", "#2eb88e", "#14785f"],
  Cache: ["#ffb28f", "#fb7244", "#cb3f24"],
  Storage: ["#a3c5df", "#6585a5", "#415777"],
  API: ["#85dce1", "#30b3c2", "#057986"],
  Auth: ["#ffdd81", "#ffb31e", "#d47a0e"],
  Email: ["#a4cdff", "#5394f8", "#2863cb"],
  Payment: ["#fdb6c6", "#f16b91", "#b33763"],
};
function Rack({ type }) {
  const layers = type === "Cache" ? [31, 20, 9] : [30, 14];
  return layers.map((y) => (
    <g key={y} transform={"translate(0 " + y + ")"}>
      <path fill="var(--dark)" d="M5 0h54v11L32 24 5 11Z" />
      <path fill="var(--mid)" d="M32 10 59 0v11L32 24Z" />
      <path fill="var(--light)" d="M5 0 32-12 59 0 32 13Z" />
      <path
        d="M10 6l10 5"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="26" cy="14" r="1.6" fill="#fff9" />
    </g>
  ));
}
function Drum() {
  return [37, 23, 9].map((y) => (
    <g key={y} transform={"translate(0 " + y + ")"}>
      <path fill="var(--mid)" d="M9 3h46v11a23 9 0 0 1-46 0Z" />
      <path fill="var(--dark)" d="M9 3h10v18Q9 18 9 14Z" />
      <ellipse cx="32" cy="3" rx="23" ry="9" fill="var(--light)" />
      <path
        d="M39 16l7-1.6"
        stroke="white"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </g>
  ));
}
function Screen({ api }) {
  return (
    <>
      <path d="m17 50 14-7 17 8-14 8Z" fill="var(--mid)" />
      <path d="M17 50v3l17 9 14-8v-3l-14 8z" fill="var(--dark)" />
      <path d="M26 30v20l11 5V30Z" fill="var(--dark)" />
      <path fill="var(--light)" d="m5 7 6-4 48 18v33l-6 4Z" />
      <path fill="var(--dark)" d="m5 7 48 18v33L5 39Z" />
      <g transform="matrix(1 .39 0 1 9 12)">
        <rect width="40" height="24" rx="1" fill="var(--mid)" />
        {api ? (
          <path
            d="m14 7-6 5 6 5m12-10 6 5-6 5M22 5l-4 14"
            fill="none"
            stroke="#fff"
            strokeWidth="2.7"
          />
        ) : (
          <>
            <rect width="40" height="5" fill="white" />
            <rect x="4" y="9" width="13" height="11" fill="var(--light)" />
            <path stroke="white" strokeWidth="2" d="M21 11h14M21 16h9" />
          </>
        )}
      </g>
    </>
  );
}
function Face({ type }) {
  if (type === "Queue")
    return [30, 17, 4].map((x) => (
      <g key={x} transform={"translate(" + x + " " + (18 - x * 0.45) + ")"}>
        <path d="M0 6 6 2 29 13 23 17Z" fill="var(--light)" />
        <path d="M0 6 23 17v27L0 33Z" fill="var(--mid)" />
        <path d="M23 17 29 13v27l-6 4Z" fill="var(--dark)" />
        <path d="M5 16l13 6M5 22l9 4" stroke="white" strokeWidth="2.5" />
      </g>
    ));
  if (type === "Database") return <Drum />;
  if (type === "Backend" || type === "Cache" || type === "Storage")
    return <Rack type={type} />;
  if (type === "Frontend" || type === "API")
    return <Screen api={type === "API"} />;
  if (type === "Auth")
    return (
      <>
        <path
          d="M20 29v-9a12 13 0 1 1 24 0v10"
          stroke="var(--dark)"
          strokeWidth="7"
          fill="none"
        />
        <path
          d="M22 27v-9a11 12 0 1 1 22 0v10"
          stroke="var(--light)"
          strokeWidth="4"
          fill="none"
        />
        <path d="M8 28 24 20 56 30 40 39Z" fill="var(--light)" />
        <path d="M8 28 40 39v22L8 50Z" fill="var(--mid)" />
        <path d="M56 30 40 39v22l16-10Z" fill="var(--dark)" />
        <path stroke="#813c10" strokeWidth="4" d="M24 42v7" />
        <circle cx="24" cy="41" r="3.7" fill="#813c10" />
      </>
    );
  return (
    <>
      <path d="m6 22 48-17 5 4v34L11 61l-5-4Z" fill="var(--dark)" />
      <path d="m6 22 48-17 5 4-48 18Z" fill="var(--light)" />
      <g transform="matrix(1 -.375 0 1 11 27)">
        <rect width="48" height="34" rx="2" fill="var(--mid)" />
        {type === "Email" ? (
          <>
            <path d="M0 34 24 13 48 34Z" fill="var(--light)" />
            <path d="M0 3 24 23 48 3Z" fill="var(--dark)" />
            <path d="M0 0 24 20 48 0Z" fill="#d7eaff" />
          </>
        ) : (
          <>
            <path stroke="var(--dark)" strokeWidth="7" d="M0 10h48" />
            <rect x="6" y="19" width="10" height="7" rx="2" fill="#ffdf99" />
            <path stroke="white" strokeWidth="2" d="M28 25h13" />
          </>
        )}
      </g>
    </>
  );
}
export function Icon({ type }) {
  const [light, mid, dark] = finishes[type];
  return (
    <svg
      aria-hidden="true"
      className="tile"
      viewBox="0 0 64 64"
      style={{ "--light": light, "--mid": mid, "--dark": dark }}
    >
      <Face type={type} />
    </svg>
  );
}
