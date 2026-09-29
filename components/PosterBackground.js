export default function PosterBackground({ media, variant = "subtle" }) {
  const imageUrl = media?.posterUrl || media?.imageUrl;
  if (!imageUrl) return null;

  const isFeatured = variant === "featured";

  return (
    <div
      aria-hidden="true"
      className={`poster-background pointer-events-none absolute inset-0 z-0 ${
        isFeatured ? "poster-background-featured" : ""
      }`}
      style={{
        backgroundImage: `${
          isFeatured
            ? "linear-gradient(180deg, rgb(7 8 9 / 10%), rgb(7 8 9 / 48%))"
            : "linear-gradient(180deg, rgb(7 8 9 / 45%), rgb(7 8 9 / 72%))"
        }, url("${imageUrl}")`,
      }}
    />
  );
}
