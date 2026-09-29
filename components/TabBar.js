"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Strength", icon: "branch" },
  { href: "/skills", label: "Skills", icon: "skills" },
  { href: "/fitness", label: "Fitness", icon: "fitness" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

function TabIcon({ name }) {
  const paths = {
    branch: (
      <path d="M6 19V8m0 0 4-4m-4 4-4-4m4 9 5 5m-5-5 5-5m2 11V7m0 0 4-4m-4 4-4-4" />
    ),
    skills: (
      <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" />
    ),
    fitness: <path d="M4 9v6m-2-5v4m4-5v6m0-3h12m0-3v6m4-5v4m-2-5v6" />,
    profile: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
    >
      {paths[name]}
    </svg>
  );
}

export default function TabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/onboarding")) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(10px+env(safe-area-inset-bottom))]">
      <nav
        aria-label="Main navigation"
        className="liquid-nav pointer-events-auto mx-auto grid h-[72px] max-w-md grid-cols-4"
      >
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`liquid-nav-link relative z-10 flex flex-col items-center justify-center gap-1 rounded-[22px] text-[11px] font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37] ${
                active ? "text-[#D4AF37]" : "text-[#8a7040]"
              }`}
            >
              <span className="liquid-nav-icon flex h-7 items-center justify-center">
                <TabIcon name={tab.icon} />
              </span>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
