// Avatars « Hunter », dessines a la main en 64 x 64. Deux familles : des personnages pour les
// utilisateurs, des batiments et machines a antenne pour les organisations.
// Codes autorises : backend/accounts/models.py (STUDENT_AVATARS, ORGANIZATION_AVATARS).

const INK = "#13222b";
const METAL = "#c9d6dc";
const AQUA = "#6fdcdc";
const RED = "#d64545";
const YELLOW = "#f4b400";
const WHITE = "#ffffff";

const line = { fill: "none", stroke: INK, strokeWidth: 2.5, strokeLinecap: "round" };
const shape = { stroke: INK, strokeWidth: 2.5, strokeLinejoin: "round" };

function Eyes({ y = 36, left = 25, right = 39, r = 6.5 }) {
  return [left, right].map((x, i) => (
    <g key={x}>
      <circle cx={x} cy={y} r={r} fill={WHITE} stroke={INK} strokeWidth="2.5" />
      <circle cx={x + (i ? -1 : 1)} cy={y + 0.5} r={r * 0.45} fill={INK} />
    </g>
  ));
}

const Smile = ({ y = 48, x = 32 }) => <path {...line} d={`M${x - 5} ${y}q5 4 10 0`} />;

function Mast({ from = 24, to = 9, x = 32, waves = false }) {
  return (
    <>
      <path {...line} strokeWidth="3" d={`M${x} ${from}V${to}`} />
      <circle cx={x} cy={to - 1} r="3.5" fill={AQUA} stroke={INK} strokeWidth="2" />
      {waves && (
        <path
          {...line}
          stroke={AQUA}
          d={`M${x - 8} ${to - 5}q-3 4 0 8M${x + 8} ${to - 5}q3 4 0 8`}
        />
      )}
    </>
  );
}

/** Le corps de Hunter : un fil de fer plie. */
const Wire = () =>
  [
    [INK, 9],
    [METAL, 5],
  ].map(([stroke, width]) => (
    <path
      key={stroke}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      d="M19 68V37a13 13 0 0 1 26 0V68"
    />
  ));

const Body = ({ children }) => (
  <>
    <Wire />
    <Eyes />
    <Smile />
    {children}
  </>
);

const DRAWINGS = {
  // Utilisateurs
  classic: [
    "#d7eeee",
    <>
      <Mast waves />
      <Body />
    </>,
  ],
  hoodie: [
    "#e3dcf7",
    <>
      <Mast from={14} to={8} />
      <path {...shape} fill="#6b4fb8" d="M7 68V38a25 25 0 0 1 50 0V68z" />
      <path {...shape} fill="#3d2c70" d="M14 68V39a18 19 0 0 1 36 0V68z" />
      <Body />
      <path {...line} stroke={WHITE} d="M16 54v8M48 54v8" />
    </>,
  ],
  detective: [
    "#f1e3d0",
    <>
      <Mast from={14} to={7} />
      <Body />
      <path {...shape} fill="#8a5a33" d="M20 25q1-13 12-13t12 13z" />
      <path {...shape} fill="#6d4526" d="M11 25q21-5 42 0q-21 7-42 0z" />
      <circle cx="40" cy="37" r="10" fill="none" stroke={YELLOW} strokeWidth="3" />
      <path {...line} strokeWidth="5" d="M48 45l8 9" />
    </>,
  ],
  ninja: [
    "#f7d9d9",
    <>
      <Mast from={18} to={8} />
      <path {...shape} fill="#22313b" d="M13 68V37a19 19 0 0 1 38 0V68z" />
      <rect x="16" y="29" width="32" height="15" rx="7" fill={METAL} />
      <Eyes r={5.5} />
      <path {...shape} fill={RED} d="M14 22h36v6H14zM49 23l11-5-3 7 5 4-12-1z" />
    </>,
  ],
  wizard: [
    "#dde1fa",
    <>
      <Wire />
      <Eyes />
      <path {...shape} fill={WHITE} d="M21 46q11 5 22 0q0 14-11 19q-11-5-11-19z" />
      <path {...shape} fill="#4356b8" d="M15 27L36 4l13 23z" />
      <path {...shape} fill="#31408f" d="M9 27q23-5 46 0q-23 6-46 0z" />
      <circle cx="36" cy="5" r="3.5" fill={AQUA} stroke={INK} strokeWidth="2" />
      <path fill={YELLOW} d="M32 13l1.5 3 3 .5-2 2 .5 3-3-1.500-3 1.500.5-3-2-2 3-.5z" />
    </>,
  ],
  astronaut: [
    "#1f3a52",
    <>
      <Mast from={16} to={7} />
      <path {...shape} fill={WHITE} d="M8 68q0-12 12-12h24q12 0 12 12z" />
      <circle cx="32" cy="37" r="22" {...shape} fill="#d3eef5" />
      <Wire />
      <path {...shape} fill={WHITE} d="M12 57h40v12H12z" />
      <Eyes />
      <Smile />
      <path {...line} stroke={WHITE} strokeWidth="3" d="M16 29q3-7 9-9" />
      <rect x="27" y="60" width="10" height="5" rx="2" fill={RED} />
    </>,
  ],
  pirate: [
    "#cfe6f5",
    <>
      <Mast from={20} to={8} />
      <Body />
      <path {...line} d="M17 27l30 17" />
      <circle cx="39" cy="37" r="7.5" fill={INK} />
      <path {...shape} fill={RED} d="M16 28a16 14 0 0 1 32 0q-16-5-32 0z" />
      <path {...shape} fill={RED} d="M47 27l11 1-6 4 3 6-9-7z" />
      <g fill={WHITE}>
        <circle cx="25" cy="21" r="1.700" />
        <circle cx="33" cy="18" r="1.700" />
        <circle cx="40" cy="22" r="1.700" />
      </g>
    </>,
  ],
  gamer: [
    "#d9f2dc",
    <>
      <Mast from={18} to={7} />
      <Body />
      <path {...line} strokeWidth="5" d="M12 36a20 20 0 0 1 40 0" />
      <rect x="7" y="33" width="9" height="15" rx="4" {...shape} fill="#2fa84f" />
      <rect x="48" y="33" width="9" height="15" rx="4" {...shape} fill="#2fa84f" />
      <path {...line} d="M52 48q0 7-11 7" />
      <circle cx="40" cy="55" r="2.500" fill={INK} />
    </>,
  ],
  // Organisations
  tower: [
    "#d7eeee",
    <>
      <path
        {...line}
        strokeWidth="4"
        d="M32 16L14 61M32 16l18 45M17 53h30M21 44l26 9M43 44l-26 9"
      />
      <Mast from={18} to={9} waves />
      <Eyes y={33} />
    </>,
  ],
  school: [
    "#f1e3d0",
    <>
      <Mast from={16} to={7} />
      <rect x="12" y="28" width="40" height="30" {...shape} fill={WHITE} />
      <path {...shape} fill={RED} d="M6 29L32 14l26 15z" />
      <path {...line} d="M17 33v21M47 33v21" />
      <path {...shape} fill="#8a5a33" d="M27 58V50a5 5 0 0 1 10 0v8z" />
      <path {...shape} fill={METAL} d="M8 57h48v5H8z" />
      <Eyes y={38} left={26} right={38} r={5.5} />
    </>,
  ],
  rocket: [
    "#1f3a52",
    <>
      <path {...shape} fill={YELLOW} d="M25 52h14l-7 12z" />
      <path {...shape} fill={RED} d="M21 36L9 54l13-3zM43 36l12 18-13-3z" />
      <path {...shape} fill={WHITE} d="M32 9c13 11 14 27 10 44H22C18 36 19 20 32 9z" />
      <path {...shape} fill={RED} d="M32 9q6 5 9 12H23q3-7 9-12z" />
      <circle cx="32" cy="7" r="3.5" fill={AQUA} stroke={INK} strokeWidth="2" />
      <Eyes y={32} left={26} right={38} r={6} />
      <Smile y={43} />
    </>,
  ],
  lighthouse: [
    "#cfe6f5",
    <>
      <path fill={YELLOW} opacity=".7" d="M24 18L2 10v18zM40 18l22-8v18z" />
      <path {...shape} fill={WHITE} d="M23 24h18l6 37H17z" />
      <path fill={RED} d="M20.500 44h23l1.300 8H19.200z" />
      <rect x="24" y="14" width="16" height="10" {...shape} fill={YELLOW} />
      <path {...shape} fill={RED} d="M21 15l11-7 11 7z" />
      <circle cx="32" cy="6" r="3" fill={AQUA} stroke={INK} strokeWidth="2" />
      <path {...shape} fill={METAL} d="M11 60h42v5H11z" />
      <Eyes y={33} left={26} right={38} r={6} />
    </>,
  ],
  server: [
    "#e3dcf7",
    <>
      <Mast from={18} to={8} waves />
      <rect x="12" y="18" width="40" height="42" rx="5" {...shape} fill="#33475a" />
      <path {...line} stroke={METAL} d="M12 46h40" />
      <Eyes y={32} />
      <g>
        <circle cx="20" cy="53" r="2.500" fill="#4fd37a" />
        <circle cx="28" cy="53" r="2.500" fill={YELLOW} />
        <path {...line} stroke={METAL} d="M36 53h9" />
      </g>
    </>,
  ],
  dish: [
    "#f7d9d9",
    <>
      <path {...shape} fill="#33475a" d="M27 48h10l7 14H20z" />
      <circle cx="31" cy="33" r="20" {...shape} fill={WHITE} />
      <circle cx="31" cy="33" r="14.500" fill="none" stroke={METAL} strokeWidth="2" />
      <path {...line} strokeWidth="3" d="M44 20l8-8" />
      <circle cx="53" cy="11" r="4" fill={AQUA} stroke={INK} strokeWidth="2" />
      <Eyes y={31} left={24} right={38} />
      <Smile x={31} y={42} />
    </>,
  ],
  factory: [
    "#d9f2dc",
    <>
      <path {...shape} fill="#8a5a33" d="M43 32l2-18h8l2 18z" />
      <Mast x={49} from={14} to={7} />
      <path {...shape} fill={YELLOW} d="M7 60V32l13-10v10l13-10v10l13-10v10h11v28z" />
      <Eyes y={42} />
      <path {...line} d="M14 54h36" />
    </>,
  ],
  chip: [
    "#dde1fa",
    <>
      <Mast from={18} to={8} />
      <path
        {...line}
        stroke="#b98900"
        strokeWidth="3.500"
        d="M7 27h50M7 37h50M7 47h50M22 14v48M42 14v48"
      />
      <rect x="13" y="19" width="38" height="38" rx="5" {...shape} fill="#1f7a5c" />
      <Eyes y={36} />
      <Smile />
    </>,
  ],
};

/** Dessin decoratif : le nom est toujours ecrit a cote. Prop code : voir DRAWINGS. */
export default function HunterAvatar({ code }) {
  const [background, drawing] = DRAWINGS[code] ?? DRAWINGS.classic;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path fill={background} d="M0 0h64v64H0z" />
      {drawing}
    </svg>
  );
}
