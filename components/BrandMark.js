export default function BrandMark({ size = 40, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full bg-[#070809] bg-center bg-no-repeat ${className}`}
      style={{
        width: size,
        height: size,
        backgroundImage: "url('/icons/icon-512.png')",
        backgroundSize: "cover",
      }}
    />
  );
}
