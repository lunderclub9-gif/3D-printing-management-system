import Link from 'next/link'
import Image from 'next/image'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#1A1A1A]">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#09090B] px-6 py-4">
        <Link href="/" className="flex w-fit items-center gap-2.5">
          <Image
            src="/images/lunder-logo.png"
            alt="LUNDER'S 3D STUDIO"
            width={40}
            height={40}
            className="rounded-full ring-1 ring-[#EF4444]/40"
            priority
          />
          <span className="text-lg font-extrabold tracking-tight text-white">
            LUNDER&apos;S <span className="text-[#EF4444]">3D STUDIO</span>
          </span>
        </Link>
      </header>

      {/* Centered content */}
      <main className="flex flex-1 items-center justify-center bg-[#09090B] px-4 py-12">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#09090B] py-4 text-center text-sm text-zinc-500">
        © {new Date().getFullYear()} LUNDER&apos;S 3D STUDIO. Tous droits réservés.
      </footer>
    </div>
  )
}
