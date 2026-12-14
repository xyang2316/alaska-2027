export function Avatar({ i, size = 48 }: { i: number; size?: number }) {
  const fox = i >= 2,
    fur = fox ? "#ee893d" : i ? "#a57953" : "#faf9f2",
    ink = "#392d2e";
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill={fur}
      stroke={ink}
      strokeWidth="2.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <circle
        cx="50"
        cy="50"
        r="49"
        fill={["#cce5f1", "#d8e7ca", "#f6ddba", "#c7eae3"][i]}
        stroke="none"
      />
      <path
        d="M30 91Q50 69 70 91Q50 102 30 91"
        fill={["#539bb0", "#c87048", "#ac4538", "#188982"][i]}
      />
      {[0, 1].map((k) => (
        <g key={k} transform={k ? "translate(100) scale(-1 1)" : ""}>
          <path d="M15 51Q8 8 18 13L44 35" fill={i ? fur : "#8491a7"} />
          <path d="M20 40L18 22L33 35" fill="#ecad9e" stroke="none" />
        </g>
      ))}
      <path
        d={
          fox
            ? "M50 26Q82 24 91 62L83 61L87 68L58 86Q50 91 42 86L13 68L17 61L9 62Q18 25 50 26Z"
            : "M50 25Q83 24 87 55L92 62L86 63L89 69Q78 87 50 87Q22 87 11 69L14 63L8 62L13 55Q17 25 50 25Z"
        }
      />
      {i === 0 && (
        <path
          stroke="none"
          fill="#8b97aa"
          d="M50 28Q21 25 16 55Q18 76 40 65L50 39L60 65Q82 76 84 55Q79 25 50 28"
        />
      )}
      {i === 1 && (
        <path
          stroke="#49362e"
          strokeWidth="5"
          fill="none"
          d="M37 43L40 30L50 40L60 30L63 43M17 52L25 55M16 63L24 62M83 52L75 55M84 63L76 62"
        />
      )}
      {fox && (
        <path
          fill="#ffefd6"
          stroke="none"
          d="M15 57Q38 56 50 70Q62 56 85 57L80 64L84 67L55 86H45L16 67L20 64Z"
        />
      )}
      <ellipse
        cx="50"
        cy="72"
        rx="15"
        ry="10"
        fill={i === 1 ? "#ebc697" : "#fff4e2"}
        stroke="none"
      />
      {[0, 1].map((k) => (
        <g key={k} transform={k ? "translate(100) scale(-1 1)" : ""}>
          {i === 3 ? (
            <>
              <path d="M16 47H47Q47 67 31 65Q16 65 16 47" fill="#243540" />
              <path d="M23 56L29 50M30 58L37 51" stroke="#8acccd" />
            </>
          ) : (
            <>
              <ellipse
                cx="34"
                cy="55"
                rx="7"
                ry="8"
                fill={fox ? ink : i ? "#bfda62" : "#67beef"}
              />
              <ellipse cx="34" cy="55" rx="3" ry="6" fill={ink} stroke="none" />
              <circle cx="32" cy="52" r="2.5" fill="white" stroke="none" />
            </>
          )}
          <ellipse
            cx="26"
            cy="68"
            rx="5"
            ry="2.7"
            fill="#e99283"
            stroke="none"
          />
          {!fox && <path d="M22 69L8 67M23 73L12 77" strokeWidth="1.6" />}
        </g>
      ))}
      <path d="M45 66Q50 64 55 66Q50 75 45 66" fill={i ? ink : "#ed999d"} />
      <path d="M43 73Q46 77 50 71Q54 77 57 73" fill="none" />
      {i === 3 && <path d="M45 49H55" />}
      {i === 2 && (
        <g transform="rotate(-6 50 26)">
          <path fill="#945632" d="M26 32L32 10Q35 4 50 10Q65 4 68 10L74 32" />
          <path d="M30 24H70" strokeWidth="6" />
          <path fill="#bd7740" d="M8 23Q50 35 92 23Q90 39 50 38Q10 39 8 23Z" />
          <path
            fill="#ffe38d"
            strokeWidth="1"
            d="M50 17L53 22H59L54 26L56 32L50 29L44 32L46 26L41 22H47Z"
          />
        </g>
      )}
    </svg>
  );
}
