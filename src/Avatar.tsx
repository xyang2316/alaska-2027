import { useId } from "react";
export function Avatar({ i, size = 48 }: { i: number; size?: number }) {
  const id = useId().replace(/:/g, "");
  const fox = i >= 2,
    tab = i === 1,
    white = i === 0;
  const paint = (s: string) => "url(#" + id + s + ")";
  const dark = fox ? "#402421" : tab ? "#30231b" : "#45424a";
  const coat = fox
    ? ["#ffbf60", "#da6021", "#822c17"]
    : tab
      ? ["#d8b282", "#88623f", "#413126"]
      : ["#c8c8ca", "#86838a", "#403943"];
  const iris = white
    ? ["#aceaff", "#52a5d9", "#205085"]
    : tab
      ? ["#f0ef88", "#b8c65d", "#72792a"]
      : ["#ffd570", "#b36a19", "#6c3615"];
  const gradients = {
    fur: coat,
    eye: iris,
    cream: ["#fffef7", "#f6ebd9", "#c5b3a4"],
    ear: ["#ecaf9b", "#946557", "#412e2b"],
    lens: ["#82bbc3", "#283d49", "#111a24"],
    hat: ["#d89453", "#985626", "#502b1a"],
  };
  const side = (k: number) => (k ? "translate(120 0) scale(-1 1)" : "");
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 120 120">
      <defs>
        {Object.entries(gradients).map(([s, c]) => (
          <radialGradient
            key={s}
            id={id + s}
            cx="48%"
            cy={s === "eye" ? "80%" : "35%"}
            r="69%"
          >
            {c.map((color, j) => (
              <stop key={color} offset={j / 2} stopColor={color} />
            ))}
          </radialGradient>
        ))}
        <clipPath id={id + "clip"}>
          <circle cx="60" cy="60" r="59" />
        </clipPath>
      </defs>
      <g clipPath={paint("clip")}>
        <rect
          width="120"
          height="120"
          fill={["#b9d6df", "#cbd8bd", "#eed5b5", "#b4d9d4"][i]}
        />
        <path
          fill={paint(white ? "cream" : "fur")}
          d="M14 120L25 93L19 96L37 72H83L101 96L95 93L106 120Z"
        />
        {fox && (
          <path
            fill={paint("cream")}
            d="M27 78L35 107L38 100L50 120H70L82 100L85 107L93 78Z"
          />
        )}
        <g transform="translate(6 11) scale(.9)">
          {[0, 1].map((k) => (
            <g key={k} transform={side(k)}>
              <path
                fill={dark}
                d={
                  fox
                    ? "M14 62Q10 26 19 7Q23 2 28 9Q45 23 49 43Z"
                    : "M15 61Q9 39 20 9Q22 5 27 8Q43 17 52 39Z"
                }
              />
              <path fill={paint("ear")} d="M19 52Q14 31 23 13Q36 21 44 38Z" />
              <path
                fill="#f6dfc1"
                opacity=".86"
                d="M19 48L20 26L24 36L25 21L29 34L31 27L38 38Z"
              />
            </g>
          ))}
          <path
            fill={paint("fur")}
            d={
              fox
                ? "M60 26Q90 23 100 50L114 71L106 69L112 80L104 77L106 84Q85 84 70 103Q60 111 50 103Q35 84 14 84L16 77L8 80L14 69L6 71L20 50Q30 23 60 26Z"
                : tab
                  ? "M60 26Q99 25 105 61L110 74L105 73L106 81Q87 99 60 104Q33 99 14 81L15 73L10 74L15 61Q21 25 60 26Z"
                  : "M60 26Q99 24 103 55L114 71L106 69L116 85L107 81L111 98L97 91L96 106L86 102L82 114L69 109L60 116L51 109L38 114L34 102L24 106L23 91L9 98L13 81L4 85L14 69L6 71L17 55Q21 24 60 26Z"
            }
          />
          {[0, 1].map((k) => (
            <g key={k} transform={side(k)}>
              {white && (
                <>
                  <path
                    fill={paint("cream")}
                    d="M60 37Q54 43 48 65Q39 81 19 62L21 73L13 68L21 85L14 82L31 101L32 95L48 110L61 106Z"
                  />
                  <path
                    fill="#473d3c"
                    opacity=".65"
                    d="M18 57Q38 37 50 57L46 66L31 70Z"
                  />
                </>
              )}
              {tab && (
                <g fill={dark}>
                  <path d="M59 26L55 46L45 34L41 48L36 32L45 28L53 36L52 27ZM31 33L37 48L23 40ZM16 51L32 56L19 46ZM14 63L35 72L15 69ZM17 78L35 78L23 85Z" />
                  <path d="M56 59Q45 46 25 52Q41 39 56 59" fill="#efd9ad" />
                </g>
              )}
              {fox && (
                <>
                  <path
                    fill={paint("cream")}
                    d="M12 74L23 75L19 64Q35 75 43 70L58 92L60 106Q38 88 14 82L21 81Z"
                  />
                  <path fill="#823d1a" d="M24 48L43 53L54 72L33 62Z" />
                  <path fill="#fdd896" d="M29 46Q42 42 48 54Z" />
                </>
              )}
              {Array.from({ length: 17 }, (_, j) => (
                <path
                  key={j}
                  d={`M${19 + j * 1.85} ${47 - Math.sin(j * 0.18) * 14}l${-4 + j * 0.28} ${-4 - (j % 4)}`}
                  fill="none"
                  stroke={j % 3 ? "#fff1cf" : dark}
                  strokeWidth="1.1"
                  opacity=".24"
                />
              ))}
              {i !== 3 && (
                <g transform={fox ? "translate(4 7) scale(.92 .91)" : ""}>
                  <path
                    fill="#211d1b"
                    d="M24 53Q40 43 51 61Q48 73 35 71Q24 69 24 53Z"
                  />
                  <path
                    fill={paint("eye")}
                    d="M27 55Q40 47 49 61Q47 71 35 69Q27 67 27 55"
                  />
                  <ellipse
                    cx="38"
                    cy="60"
                    rx={fox ? 5.2 : 6.8}
                    ry="8"
                    fill="#17191a"
                  />
                  <circle cx="34" cy="56" r="3.1" fill="white" />
                  <path
                    d="M28 69Q37 76 47 70"
                    stroke="#ffe2b4"
                    fill="none"
                    strokeWidth="1.4"
                  />
                </g>
              )}
              <path
                fill={paint("cream")}
                d={
                  fox
                    ? "M60 94L59 104Q40 97 39 78L49 83Z"
                    : "M61 81Q44 64 31 83Q36 98 55 94L61 90Z"
                }
              />
              {!fox && (
                <g fill="none" stroke="#fff8e9" strokeWidth=".9" opacity=".9">
                  {[0, 1, 2].map((j) => (
                    <path
                      key={j}
                      d={`M45 ${82 + j * 3} Q20 ${76 + j * 5} 3 ${83 + j * 8}`}
                    />
                  ))}
                </g>
              )}
            </g>
          ))}
          {fox && (
            <path
              fill={paint("fur")}
              d="M50 62Q60 43 70 62L74 86L60 95L46 86Z"
            />
          )}
          <g transform={fox ? "translate(0 7)" : ""}>
            <path fill={paint("cream")} d="M47 90Q60 111 73 90L60 86Z" />
            <path
              fill="none"
              stroke="#523830"
              strokeWidth="1.6"
              d="M60 82V89Q54 94 47 91M60 89Q66 94 73 91"
            />
            <path
              fill={fox ? "#221f22" : white ? "#d78287" : "#9d5142"}
              stroke={fox ? "#161417" : "#7d4841"}
              strokeWidth="1.4"
              d="M51 78Q60 75 69 78L66 84L60 88L54 84Z"
            />
            <path
              d="M55 79Q60 77 65 79"
              fill="none"
              stroke="white"
              opacity=".5"
              strokeWidth="1.7"
            />
          </g>
          {i === 2 && (
            <g transform="translate(26 -5) scale(.565 1.03) rotate(-5 60 31)">
              <path
                fill={paint("hat")}
                stroke="#4e2919"
                strokeWidth="2"
                d="M27 37L34 9Q37 0 60 9Q83 0 86 9L93 37Z"
              />
              <path d="M31 24Q60 30 89 24L91 34H29Z" fill="#43261a" />
              <path
                fill={paint("hat")}
                stroke="#572516"
                strokeWidth="2"
                d="M4 24Q60 42 116 24Q106 44 60 42Q14 44 4 24Z"
              />
              <path
                fill="#ffdd86"
                d="M60 18L63 25H70L64 30L66 37L60 33L54 37L56 30L50 25H57Z"
              />
            </g>
          )}
          {i === 3 && (
            <g stroke="#1b2025" strokeWidth="3">
              <path d="M15 53Q60 58 105 53" fill="none" />
              {[0, 1].map((k) => (
                <g transform={side(k)} key={k}>
                  <path
                    fill={paint("lens")}
                    d="M18 52Q37 47 55 54Q53 75 34 72Q19 71 18 52Z"
                  />
                  <path
                    stroke="#b6e1ef"
                    strokeWidth="2"
                    opacity=".7"
                    d="M25 63L35 53M32 64L42 54"
                  />
                </g>
              ))}
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}
