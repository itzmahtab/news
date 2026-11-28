import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-[100dvh] place-items-center px-4 py-10">
      <div className="relative w-full max-w-md">
        <div className="absolute -left-4 -top-4 size-28 rounded-full bg-pink mix-blend-multiply dark:mix-blend-screen" aria-hidden="true" />
        <div className="absolute -bottom-5 -right-3 size-36 rounded-full bg-blue opacity-80 mix-blend-multiply dark:mix-blend-screen" aria-hidden="true" />
        <div className="plate plate-yellow relative rounded-[0.5rem] border-2 border-fg bg-bg p-7">{children}</div>
      </div>
    </main>
  );
}
