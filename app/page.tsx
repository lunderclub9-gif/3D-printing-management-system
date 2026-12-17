import Link from 'next/link'
import { ArrowRight, Box, Layers, ShieldCheck, Star, Truck, Sparkles, MapPin } from 'lucide-react'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import ProductCard from '@/components/products/ProductCard'
import BeforeAfterSlider from '@/components/landing/BeforeAfterSlider'
import FaqAccordion from '@/components/landing/FaqAccordion'
import { getHomepageData } from '@/lib/data/storefront'
import { formatCurrency } from '@/lib/utils/format'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { settings, categories, heroProduct, newArrivals, bestSellers, reviews, faqs } =
    await getHomepageData()

  const heroImg = settings.heroImageUrl || heroProduct?.imageUrl || null
  const heroPrice = heroProduct ? (heroProduct.salePrice ?? heroProduct.basePrice) : null

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#09090B] text-zinc-100">
      <Navbar />

      <main className="flex-1">
        {/* ── HERO SECTION ─────────────────────────────────────────── */}
        <section className="relative overflow-hidden border-b border-white/[0.08]">
          <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-[#3B82F6]/15 blur-3xl" />
          <div className="pointer-events-none absolute right-1/4 -bottom-40 h-96 w-96 rounded-full bg-[#EF4444]/10 blur-3xl" />

          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8 lg:py-20">
            <div className="min-w-0 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-[#3B82F6] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                {settings.heroBadge}
              </span>

              <h1 className="mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
                {settings.heroTitle}
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                {settings.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href={settings.heroCtaHref || '/products'}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3B82F6] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-500"
                >
                  {settings.heroCtaLabel || 'Découvrir la boutique'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/sur-mesure"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#111114] px-6 py-3.5 text-sm font-semibold text-white transition hover:border-blue-500/50 hover:bg-white/[0.06]"
                >
                  <Box className="h-4 w-4 text-[#3B82F6]" />
                  Impression Sur Mesure 3D
                </Link>
              </div>

              {/* Categories quick pills */}
              {categories.length > 0 && (
                <div className="mt-8 flex flex-wrap gap-2">
                  {categories.slice(0, 6).map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/products?category=${cat.slug}`}
                      className="rounded-full border border-white/10 bg-[#111114] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-blue-500/40 hover:text-white"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Hero Featured Product Card */}
            <div className="min-w-0 lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#111114] p-4 shadow-2xl">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-zinc-950">
                  {heroImg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={heroImg}
                      alt={heroProduct?.name ?? settings.heroTitle}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-zinc-900 to-[#09090B]">
                      <Box className="h-14 w-14 text-[#3B82F6]" />
                      <span className="text-xs font-bold tracking-widest text-zinc-400 uppercase">
                        LUNDER&apos;S 3D STUDIO
                      </span>
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-[#EF4444] px-3 py-1 text-xs font-bold text-white shadow">
                    Paiement à la livraison
                  </span>
                </div>

                {heroProduct && (
                  <div className="mt-4 flex items-center justify-between gap-3 px-1">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#3B82F6] uppercase">
                        Produit Vedette
                      </p>
                      <h2 className="truncate text-base font-bold text-white">
                        {heroProduct.name}
                      </h2>
                      {heroPrice !== null && (
                        <p className="mt-0.5 text-lg font-extrabold text-white">
                          {formatCurrency(heroPrice)}
                        </p>
                      )}
                    </div>
                    <Link
                      href={`/products/${heroProduct.slug}`}
                      className="shrink-0 rounded-xl bg-[#3B82F6] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-500"
                    >
                      Commander
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── COMPARATEUR AVANT / APRÈS ────────────────────────────── */}
        <BeforeAfterSlider
          title={settings.compareTitle}
          subtitle={settings.compareSubtitle}
          beforeImageUrl={settings.beforeImageUrl}
          beforeLabel={settings.beforeLabel}
          afterImageUrl={settings.afterImageUrl}
          afterLabel={settings.afterLabel}
        />

        {/* ── NOUVEAUTÉS ───────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold tracking-widest text-[#3B82F6] uppercase">
                Dernières sorties
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Nouveautés
              </h2>
            </div>
            <Link
              href="/products?sort=newest"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3B82F6] hover:text-blue-400"
            >
              Tout voir <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} {...p} />
            ))}
          </div>
        </section>

        {/* ── BEST-SELLERS ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold tracking-widest text-[#EF4444] uppercase">
                Les plus commandés
              </span>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Best-sellers
              </h2>
            </div>
            <Link
              href="/products?sort=featured"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3B82F6] hover:text-blue-400"
            >
              Catalogue complet <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} {...p} />
            ))}
          </div>
        </section>

        {/* ── BLOC RÉASSURANCE ─────────────────────────────────────── */}
        <section className="border-y border-white/[0.08] bg-[#111114]/60">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:grid-cols-3 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-[#3B82F6]">
                <Layers className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">PLA & PETG Haute Qualité</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                Filaments calibrés, haute précision de couches et finitions contrôlées pièce par
                pièce avant expédition.
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-[#3B82F6]">
                <Box className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">Impression Sur Mesure 3D</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                Importez vos fichiers .STL, .OBJ ou .3MF, visualisez en 3D et recevez un devis
                personnalisé rapide.
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                <Truck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">
                Paiement à la livraison · 58 Wilayas
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                Stop Desk ou à domicile partout en Algérie. Vérifiez votre colis et payez en espèces
                à la réception.
              </p>
            </div>
          </div>
        </section>

        {/* ── AVIS CLIENTS ALGÉRIE ─────────────────────────────────── */}
        {reviews.length > 0 && (
          <section id="avis" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col items-center text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold tracking-widest text-emerald-400 uppercase">
                <ShieldCheck className="h-3.5 w-3.5" /> Avis clients vérifiés
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Ils ont imprimé avec Lunder&apos;s 3D Studio
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111114]"
                >
                  {rev.photoUrl && (
                    <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-950">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={rev.photoUrl}
                        alt={rev.title ?? rev.authorName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-700'
                            }`}
                          />
                        ))}
                      </div>
                      {rev.wilayaName && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-zinc-300">
                          <MapPin className="h-3 w-3 text-[#3B82F6]" />
                          {rev.wilayaName}
                        </span>
                      )}
                    </div>
                    {rev.title && (
                      <h3 className="mt-3 text-sm font-bold text-white">{rev.title}</h3>
                    )}
                    {rev.body && (
                      <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{rev.body}</p>
                    )}
                    <p className="mt-auto pt-4 text-xs font-semibold text-zinc-300">
                      {rev.authorName}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* ── FAQ ACCORDÉON ────────────────────────────────────────── */}
        <FaqAccordion faqs={faqs} />
      </main>

      <Footer />
    </div>
  )
}
