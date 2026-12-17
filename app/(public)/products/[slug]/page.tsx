import { notFound } from 'next/navigation'
import { Star, MapPin } from 'lucide-react'
import {
  getActiveWilayas,
  getSiteSettings,
  getStorefrontProductBySlug,
} from '@/lib/data/storefront'
import ProductDetailClient from '@/components/products/ProductDetailClient'
import BeforeAfterSlider from '@/components/landing/BeforeAfterSlider'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const product = await getStorefrontProductBySlug(slug)
  return {
    title: product ? product.name : 'Produit introuvable',
    description: product?.description ?? undefined,
  }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const [product, wilayas, settings] = await Promise.all([
    getStorefrontProductBySlug(slug),
    getActiveWilayas(),
    getSiteSettings(),
  ])

  if (!product) notFound()

  const showBeforeAfter =
    Boolean(settings.beforeImageUrl && settings.afterImageUrl) &&
    (settings.heroFeaturedProductId === product.id ||
      (product.tags?.includes('avant-apres') ?? false))

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <ProductDetailClient product={product} wilayas={wilayas} />

      {showBeforeAfter && (
        <div className="border-t border-white/[0.08]">
          <BeforeAfterSlider
            title={settings.compareTitle}
            subtitle={settings.compareSubtitle}
            beforeImageUrl={settings.beforeImageUrl}
            beforeLabel={settings.beforeLabel}
            afterImageUrl={settings.afterImageUrl}
            afterLabel={settings.afterLabel}
          />
        </div>
      )}

      {product.reviews.length > 0 && (
        <section className="mx-auto max-w-7xl border-t border-white/[0.08] px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="mb-6 text-xl font-extrabold text-white">Avis clients vérifiés</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {product.reviews.map((review) => (
              <div
                key={review.id}
                className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111114]"
              >
                {review.photoUrl && (
                  <div className="aspect-[16/10] bg-zinc-950">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={review.photoUrl}
                      alt={review.title ?? review.authorName}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="p-5">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                    {review.wilayaName && (
                      <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                        <MapPin className="h-3 w-3 text-[#3B82F6]" />
                        {review.wilayaName}
                      </span>
                    )}
                  </div>
                  {review.title && <p className="text-sm font-bold text-white">{review.title}</p>}
                  {review.body && <p className="mt-1 text-sm text-zinc-400">{review.body}</p>}
                  <p className="mt-3 text-xs font-semibold text-zinc-300">{review.authorName}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
