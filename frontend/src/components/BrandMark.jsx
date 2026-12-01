export default function BrandMark({ size = 32, inverted = false }) {
  return (
    <div
      className="rounded-xl flex items-center justify-center shrink-0 shadow-sm"
      style={{
        width: size,
        height: size,
        background: inverted
          ? '#FBEAD6'
          : 'linear-gradient(135deg, #6B7556 0%, #5a6347 100%)',
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 24 24"
        fill="none"
        stroke={inverted ? '#6B7556' : '#FBEAD6'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" />
        <path d="M8.5 11.5h2l1.2-2.2 1.6 4.2 1.2-2h1.5" />
      </svg>
    </div>
  );
}
