const INK = '#3a2c20'
const PAPERS = ['#f4b8b0', '#f8dd9a', '#bfe0b8', '#aed0ea', '#d9c2ee', '#f6c99c']

// Deterministic "random" so each slip always sits in the same place
const rand = (i, n) => {
  const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453
  return v - Math.floor(v)
}

// Where the i-th paper slip rests inside the jar
function slipPosition(i) {
  return {
    x: 58 + (i % 4) * 26 + rand(i, 1) * 6,
    y: 224 - Math.floor(i / 4) * 11 + rand(i, 2) * 3,
    rot: (rand(i, 3) - 0.5) * 50,
  }
}

function Slip({ i }) {
  const { x, y, rot } = slipPosition(i)
  return (
    <rect
      x={x - 14}
      y={y - 7}
      width="28"
      height="14"
      rx="2"
      fill={PAPERS[Math.floor(rand(i, 4) * PAPERS.length)]}
      stroke="rgba(58,44,32,0.35)"
      strokeWidth="0.8"
      transform={`rotate(${rot} ${x} ${y})`}
    />
  )
}

export default function Jar({ count, dropping }) {
  const shown = Math.min(count, 52)
  const landing = slipPosition(shown) // where the next slip will land

  return (
    <svg
      className="jar"
      viewBox="0 0 200 260"
      role="img"
      aria-label={`A sealed jar holding ${count} memories`}
    >
      {/* soft shadow on the table */}
      <ellipse cx="100" cy="248" rx="62" ry="6" fill="rgba(58,44,32,0.18)" />

      {/* glass */}
      <path
        d="M68 22 L68 44 C68 52 34 56 34 84 L34 218 C34 234 44 242 60 242 L140 242 C156 242 166 234 166 218 L166 84 C166 56 132 52 132 44 L132 22"
        fill="rgba(255,255,255,0.35)"
        stroke={INK}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* sealed memories: blank on purpose */}
      {Array.from({ length: shown }, (_, i) => (
        <Slip key={i} i={i} />
      ))}

      {/* the new slip falling in */}
      {dropping && (
        <g
          className="falling"
          style={{
            '--fx': `${100 - landing.x}px`,
            '--fy': `${-(landing.y - 10)}px`,
          }}
        >
          <Slip i={shown} />
        </g>
      )}

      {/* glass highlights */}
      <path
        d="M46 96 L46 200"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M154 110 L154 160"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />

      {/* paper label */}
      <g transform="rotate(-2 100 138)">
        <rect
          x="68"
          y="120"
          width="64"
          height="36"
          rx="2"
          fill="rgba(255,250,235,0.94)"
          stroke="rgba(58,44,32,0.45)"
          strokeWidth="0.8"
        />
        <text
          x="100"
          y="146"
          textAnchor="middle"
          fontFamily="Caveat, cursive"
          fontSize="28"
          fontWeight="600"
          fill={INK}
        >
          2027
        </text>
      </g>

      {/* cork lid, lifts while a memory drops in */}
      <g className={dropping ? 'lid open' : 'lid'}>
        <rect
          x="62"
          y="8"
          width="76"
          height="14"
          rx="3"
          fill="#c49a6c"
          stroke={INK}
          strokeWidth="2"
        />
        <path
          d="M72 12 L72 18 M86 12 L86 18 M100 12 L100 18 M114 12 L114 18 M128 12 L128 18"
          stroke="rgba(58,44,32,0.3)"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  )
}
