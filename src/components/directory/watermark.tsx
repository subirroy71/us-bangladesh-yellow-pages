export function Watermark({ name, email }: { name: string; email: string }) {
  const text = `${name} ${email}`.trim();
  return (
    <div
      className="fixed inset-0 pointer-events-none z-40 overflow-hidden print:hidden"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{
          background: "repeating-linear-gradient(135deg, transparent, transparent 200px, rgba(0,0,0,0.02) 200px, rgba(0,0,0,0.02) 201px)",
        }}
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            className="absolute text-gray-300/30 font-bold text-lg whitespace-nowrap select-none"
            style={{
              top: `${8 + i * 8}%`,
              left: "50%",
              transform: `translate(-50%, -50%) rotate(-35deg)`,
              fontSize: "1.1rem",
              letterSpacing: "0.2em",
            }}
          >
            {text}
          </div>
        ))}
      </div>
    </div>
  );
}
