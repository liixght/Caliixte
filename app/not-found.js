import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import { APP_NAME } from "@/config";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-6 pb-28 pt-12">
      <div className="rounded-3xl border border-[#2a2000] bg-[#0d0900] p-6">
        <div className="flex items-center gap-3">
          <BrandMark size={36} />
          <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
            {APP_NAME}
          </p>
        </div>

        <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#8a7040]">
          404 · Page not found
        </p>
        <h1 className="mt-2 text-2xl font-bold text-white">
          This path isn&apos;t on the map
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#b8a060]">
          The page you tried to open doesn&apos;t exist or may have moved. Head
          back to Strength to keep training.
        </p>

        <Link
          href="/"
          className="mt-6 flex min-h-12 w-full items-center justify-center rounded-xl bg-[#D4AF37] px-4 py-3 text-sm font-semibold text-black transition active:scale-[0.99]"
        >
          Back to Strength
        </Link>
      </div>
    </main>
  );
}
