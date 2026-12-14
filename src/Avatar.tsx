// Separate viewports keep all four portraits in one cacheable illustration.
export function Avatar({ i, size = 48 }: { i: number; size?: number }) {
  const x = (i % 2) * 627;
  const y = Math.floor(i / 2) * 627;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`${x} ${y} 627 627`}
      overflow="hidden"
    >
      <image href="crew.png" width="1254" height="1254" />
    </svg>
  );
}
