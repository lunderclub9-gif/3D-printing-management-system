'use client'

import Link from 'next/link'
import { MapPin, Phone, ShieldCheck } from 'lucide-react'
import { FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa'
import { useSiteSettings } from '@/app/providers'

export default function Footer() {
  const settings = useSiteSettings()
  const cleanWa = (settings.whatsappNumber || '213791542762').replace(/[^\d]/g, '')

  return (
    <footer className="border-t border-white/[0.08] bg-[#09090B] text-zinc-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/lunder-logo.png"
                alt="Lunder's 3D Studio"
                className="h-10 w-10 rounded-full object-cover ring-1 ring-[#EF4444]/40"
              />
              <span className="text-lg font-extrabold tracking-tight text-white">
                LUNDER&apos;S <span className="text-[#EF4444]">3D STUDIO</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
              Atelier algérien d&apos;impression 3D haute précision. Décoration gaming, accessoires
              tech, pièces sur mesure (.STL / .OBJ / .3MF) et paiement à la livraison dans les 58
              wilayas.
            </p>
            <div className="mt-4 flex flex-col gap-2 text-sm text-zinc-400">
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#3B82F6]"
              >
                <Phone className="h-4 w-4 text-[#3B82F6]" /> +{cleanWa} (WhatsApp)
              </a>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#3B82F6]" /> Livraison 58 Wilayas · Algérie
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Paiement à la livraison (COD)
              </span>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <a
                href={`https://wa.me/${cleanWa}`}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp"
                className="rounded-xl border border-white/10 bg-[#111114] p-2.5 text-zinc-300 transition hover:border-emerald-500/50 hover:text-emerald-400"
              >
                <FaWhatsapp className="h-5 w-5" />
              </a>
              {settings.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="rounded-xl border border-white/10 bg-[#111114] p-2.5 text-zinc-300 transition hover:border-pink-500/50 hover:text-pink-400"
                >
                  <FaInstagram className="h-5 w-5" />
                </a>
              )}
              {settings.tiktokUrl && (
                <a
                  href={settings.tiktokUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="TikTok"
                  className="rounded-xl border border-white/10 bg-[#111114] p-2.5 text-zinc-300 transition hover:border-blue-500/50 hover:text-[#3B82F6]"
                >
                  <FaTiktok className="h-5 w-5" />
                </a>
              )}
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold tracking-widest text-zinc-400 uppercase">
              Boutique
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/products" className="text-zinc-400 hover:text-white">
                  Tous les produits
                </Link>
              </li>
              <li>
                <Link href="/sur-mesure" className="text-zinc-400 hover:text-white">
                  Impression Sur Mesure 3D
                </Link>
              </li>
              <li>
                <Link href="/cart" className="text-zinc-400 hover:text-white">
                  Mon panier
                </Link>
              </li>
              <li>
                <Link href="/suivre" className="text-zinc-400 hover:text-white">
                  Suivre ma commande
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-bold tracking-widest text-zinc-400 uppercase">
              Informations
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/#comparateur" className="text-zinc-400 hover:text-white">
                  Qualité & Finitions
                </Link>
              </li>
              <li>
                <Link href="/#avis" className="text-zinc-400 hover:text-white">
                  Avis clients Algérie
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="text-zinc-400 hover:text-white">
                  Questions fréquentes (FAQ)
                </Link>
              </li>
              <li>
                <Link href="/admin/dashboard" className="text-zinc-500 hover:text-zinc-300">
                  Admin Studio
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/[0.08] pt-6 text-xs text-zinc-500 sm:flex-row">
          <p>© {new Date().getFullYear()} LUNDER&apos;S 3D STUDIO. Tous droits réservés.</p>
          <p>Impression 3D en Algérie · Paiement à la livraison 58 Wilayas</p>
        </div>
      </div>
    </footer>
  )
}
