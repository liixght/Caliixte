export default function VideoPanel({ title = "Movement", media }) {
  const videoUrl = media?.videoUrl;
  const posterUrl = media?.posterUrl || media?.imageUrl;
  const posterStyle = posterUrl
    ? {
        backgroundImage: `linear-gradient(180deg, rgb(7 8 9 / 14%), rgb(7 8 9 / 58%)), url("${posterUrl}")`,
      }
    : undefined;

  return (
    <div
      role="region"
      className="video-edge-fade relative mx-auto aspect-video w-full max-w-2xl"
      aria-label={`${title} demonstration video`}
    >
      {videoUrl ? (
        <video
          className="h-full w-full object-cover"
          src={videoUrl}
          poster={posterUrl || undefined}
          autoPlay
          muted
          controls
          playsInline
          preload="metadata"
          aria-label={`${title} demonstration`}
        />
      ) : (
        <div
          role={posterUrl ? "img" : undefined}
          aria-label={posterUrl ? `${title} image guide` : undefined}
          className="video-placeholder flex h-full w-full flex-col items-center justify-center bg-cover bg-center text-center"
          style={posterStyle}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-xl text-white/80">
            ▶
          </span>
          <p className="mt-3 text-sm font-semibold text-white/80">
            {posterUrl ? "Image guide" : "Demonstration video"}
          </p>
          <p className="mt-1 text-xs text-white/50">Video coming soon</p>
        </div>
      )}
    </div>
  );
}
