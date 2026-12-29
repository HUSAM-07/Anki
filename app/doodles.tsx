import { domains } from "../lib/learning";

// Leave a little space between the ink and the lavender wash, like two passes on paper.
const wash = "var(--wash)";
const paper = "var(--sheet)";
const drawings = {
  brain: (
    <g transform="rotate(-9 32 32)">
      <path
        stroke="none"
        fill={wash}
        d="M10 35C5 28 10 19 17 20Q18 12 26 13Q33 6 40 14Q50 12 52 23Q63 26 59 38Q60 49 50 49L49 58L38 56L37 48Q27 49 24 43Q9 48 10 35Z"
      />
      <path d="M7 32C4 25 10 17 15 18Q16 10 24 12C29 5 37 8 39 12Q48 10 50 21C60 23 61 33 56 38Q57 46 47 47L46 55L36 54L34 46C27 48 23 44 22 41C12 45 4 41 7 32Z" />
      <path d="M7 32q2-5 7-4m1-10q6-1 6 6m3-12q5 1 5 7m10-7q-6 4-3 10m14-1q-5-1-7 4m13 13q-5-6-11-2m2 11q-5 0-6-4m-7 3q-1-6 5-8M22 41q-3-7 5-9m-4-3q8-6 11 3" />
      <path strokeWidth="1.9" d="m6 9 5 4m7-10 1 4M4 20l-3-1" />
    </g>
  ),
  layers: (
    <g transform="rotate(6 32 32)">
      <path fill={wash} stroke="none" d="m4 42 27-13 30 11-27 19z" />
      <path d="m3 40 26-14 30 12-27 17z" />
      <path fill={paper} d="m4 31 25-14 30 10-28 17z" />
      <path fill={wash} stroke="none" d="m6 24 27-15 29 11-28 17z" />
      <path d="M4 21 30 6q13 6 29 11L32 34Z" />
      <path d="m23 19 7-4 8 3-7 5Z" fill={paper} />
      <path d="M48 6l3-4m4 9 6-2M9 48l6 3" strokeWidth="1.9" />
    </g>
  ),
  sigma: (
    <g transform="rotate(-10 32 32)">
      <path fill={wash} fillRule="evenodd" stroke="none" d="M12 7Q42 32 62 57L11 56Z M24 32L23 46L38 46Z" />
      <path d="M10 4Q36 27 60 54L8 53Z M21 29L20 43L35 43Z M15 53v-5m7 5v-3m7 3v-4m7 4v-3m7 4v-5M10 16h4m-4 7h3m-3 7h4m-5 7h3m-3 6h4" />
      <path d="m40 7 1 12m-7-6h13m3 9 8 7m-8 0 7-8" />
    </g>
  ),
  code: (
    <g transform="rotate(-6 32 32)">
      <path fill={wash} stroke="none" d="M11 16Q32 13 57 14l-1 31 7 8q-29 4-59 0l6-10Z" />
      <path d="M8 41 9 15q0-3 3-3l40-1q3 0 3 3l-1 27M8 41 2 50q0 4 4 4 27 1 51-1 4 0 4-4l-7-8Z" />
      <path fill={paper} d="m14 17 36-1-1 20-35 1Z" />
      <path d="m25 22-5 5 5 4m12-9 5 4-5 5m-4-10-4 11M3 50l57-1M26 45h10" strokeWidth="2" />
    </g>
  ),
  network: (
    <g transform="rotate(14 32 32)">
      <path stroke="none" fill={wash} d="M8 33C8 0 60 0 60 34C59 69 8 66 8 33Z" />
      <path d="M6 31C6-2 57-2 57 31C58 66 6 66 6 31Z M31 6C13 17 15 48 32 57C48 46 50 16 31 6Z M31 6L32 57M10 18Q30 26 53 18M10 45Q29 37 53 45M6 31H57" />
      <path fill={paper} d="M39 27 60 34 50 37 48 48Z" />
    </g>
  ),
  atom: (
    <g transform="rotate(-10 32 32)">
      <path
        stroke="none"
        fill={wash}
        d="M5 25Q8 12 35 22T60 45Q55 55 30 45T5 25Z M24 7Q35 3 41 32T40 61Q29 65 23 37T24 7Z"
      />
      <ellipse cx="32" cy="32" rx="30" ry="11" transform="rotate(27 32 32)" />
      <ellipse cx="32" cy="32" rx="30" ry="11" transform="rotate(-36 32 32)" />
      <ellipse cx="32" cy="32" rx="11" ry="30" transform="rotate(-5 32 32)" />
      <circle cx="32" cy="32" r="4" fill={paper} />
      <circle cx="52" cy="12" r="3.2" fill={wash} />
      <circle cx="10" cy="43" r="3" fill={paper} />
    </g>
  ),
  chart: (
    <g transform="rotate(5 32 32)">
      <path fill={wash} stroke="none" d="M7 36Q9 28 30 32L31 20Q33 12 58 17L59 47Q56 57 33 54Q12 63 6 54Z" />
      <path d="M28 19c0-8 29-9 29-1s-29 9-29 1Zm0 0v14m29-15v27q-1 7-25 6m-4-25q11 6 29-1M33 34q15 1 24-2M33 41q14 2 24-2" />
      <path fill={paper} d="M4 36c0-8 29-8 29 0s-29 8-29 0Z" />
      <path d="M4 36v15c0 8 29 7 29 0V36M4 43c0 7 29 7 29 0M16 36h5m19-17h5M16 9v13m-6-6h12m-3-4-7 8m0-8 7 8" />
    </g>
  ),
  bot: (
    <g transform="rotate(-5 32 32)">
      <path fill={wash} stroke="none" d="M12 28q0-6 8-6l29-1q8 0 8 7l1 20q0 7-9 8l-29 1q-8-1-8-8Z" />
      <path d="M10 26q0-7 8-7l28-1q8 0 8 7l1 20q0 7-8 8l-29 1q-8-1-8-8ZM10 29Q2 27 3 35t7 6m45-13q7-1 6 6t-6 6m-23-21-2-8" />
      <circle cx="30" cy="7" r="4" fill={wash} />
      <path fill={paper} d="M16 33q0-6 6-6l19-1q7 0 7 6t-6 7l-19 1q-7 0-7-7Z" />
      <path d="M24 32v3m15-4v3" strokeWidth="3.6" />
      <path d="M27 45q5 4 10-1" />
    </g>
  ),
  book: (
    <g transform="rotate(-7 32 32)">
      <path stroke="none" fill={wash} d="m6 15 26 5q13-6 29-4v37q-12-1-27 5Q22 51 6 53Z" />
      <path d="M5 12q17-2 27 6 11-7 26-4v36q-14-1-26 5-12-6-27-5ZM32 18v37M12 22l12 2m-12 5 12 2m-12 5 9 2m19-13q7-3 12-2m-12 9 12-2" />
    </g>
  ),
};

export function SubjectDrawing({ name }: { name: string }) {
  const key = domains.find((domain) => domain.name === name)?.icon;
  return (
    <svg
      className="drawing"
      aria-hidden="true"
      viewBox="0 0 64 64"
      stroke="var(--ink)"
      strokeWidth="2.3"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawings[key as keyof typeof drawings] ?? drawings.book}
    </svg>
  );
}

// A little deck of ruled index cards, with the orbit sketched in two passes.
export function CardDrawing() {
  return (
    <svg
      className="card-drawing"
      aria-hidden="true"
      viewBox="0 0 280 212"
      fill="none"
      stroke="var(--ink)"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(13 140 110)">
        <path
          d="M68 47Q153 45 232 47Q240 47 240 55L239 165Q239 171 232 171L68 172Q59 172 60 164L60 55Q60 47 68 47Z"
          fill={wash}
        />
        <path d="M234 58L233 164L84 166" strokeWidth="1.1" />
      </g>
      <g transform="rotate(3 140 110)">
        <path
          d="M57 44L222 43Q230 43 230 51L229 162Q229 169 223 169Q151 167 58 170Q49 170 50 162L50 51Q50 44 57 44Z"
          fill={paper}
        />
        <path d="M51 145Q152 141 229 145M51 155Q149 153 228 155" stroke={wash} strokeWidth="1.3" />
      </g>
      <g transform="rotate(-10 125 103)">
        <path
          d="M40 39Q129 41 208 39Q215 39 215 47L216 157Q216 165 208 165L42 164Q34 164 34 156L33 47Q33 39 40 39Z"
          fill={paper}
        />
        <path d="M45 54l18 .2m-18 6h10M181 148l21-.2" strokeWidth="1.8" stroke="var(--muted)" />
        <path
          d="M87 82C103 60 141 86 156 109S164 145 144 133L148 128C182 102 175 75 147 84C125 93 111 129 98 126C78 120 79 89 87 82Z"
          stroke="none"
          fill={wash}
          opacity=".7"
        />
        <g transform="translate(125 101)">
          <ellipse rx="48" ry="16" transform="rotate(-17)" />
          <ellipse rx="47" ry="16" transform="rotate(44)" />
          <ellipse rx="46" ry="16" transform="rotate(104)" />
          <circle r="5.5" fill={wash} />
          <circle cx="-37" cy="-25" r="4" fill={paper} />
          <circle cx="43" cy="-17" r="4" fill={paper} />
        </g>
        <path d="M48 143l6 5 10-12" stroke="var(--purple)" strokeWidth="3" />
      </g>
      <path d="M232 9q0 17-14 20 15 1 16 18 2-17 16-20-16-2-18-18Z" fill={wash} />
      <path d="M257 45v13m-6-7h12M21 127l-13 5m17 7-9 10m4-33-11-1M51 28l-9-10m21 4-2-11M122 191q40 9 71 9" />
    </svg>
  );
}
