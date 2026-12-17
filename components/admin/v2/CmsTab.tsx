'use client'

import { useEffect, useState } from 'react'
import { Plus, Save, Star, Trash2, UploadCloud } from 'lucide-react'

interface FaqRow {
  id: string
  question: string
  answer: string
  sortOrder: number
  isActive: boolean
}

interface ReviewRow {
  id: string
  authorName: string
  wilayaName: string | null
  photoUrl: string | null
  rating: number
  title: string | null
  body: string | null
  isApproved: boolean
  isFeaturedHome: boolean
}

interface ProductOption {
  id: string
  name: string
}

export default function CmsTab() {
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [products, setProducts] = useState<ProductOption[]>([])
  const [faqs, setFaqs] = useState<FaqRow[]>([])
  const [reviews, setReviews] = useState<ReviewRow[]>([])

  const [settings, setSettings] = useState({
    announcementText: '',
    announcementEnabled: true,
    heroBadge: '',
    heroTitle: '',
    heroSubtitle: '',
    heroCtaLabel: '',
    heroCtaHref: '/products',
    heroImageUrl: '',
    heroFeaturedProductId: '',
    compareTitle: '',
    compareSubtitle: '',
    beforeImageUrl: '',
    beforeLabel: '',
    afterImageUrl: '',
    afterLabel: '',
    whatsappNumber: '',
    instagramUrl: '',
    tiktokUrl: '',
    metaPixelId: '',
    tiktokPixelId: '',
  })

  // New FAQ
  const [faqQ, setFaqQ] = useState('')
  const [faqA, setFaqA] = useState('')

  // New Review
  const [revAuthor, setRevAuthor] = useState('')
  const [revWilaya, setRevWilaya] = useState('Alger')
  const [revRating, setRevRating] = useState('5')
  const [revTitle, setRevTitle] = useState('')
  const [revBody, setRevBody] = useState('')
  const [revPhoto, setRevPhoto] = useState('')

  const loadCms = async () => {
    const [cmsRes, prodRes] = await Promise.all([
      fetch('/api/admin/cms'),
      fetch('/api/admin/products/v2'),
    ])
    const [cmsJson, prodJson] = await Promise.all([cmsRes.json(), prodRes.json()])
    if (cmsJson?.data?.siteSettings) {
      const s = cmsJson.data.siteSettings
      setSettings({
        announcementText: s.announcementText ?? '',
        announcementEnabled: s.announcementEnabled ?? true,
        heroBadge: s.heroBadge ?? '',
        heroTitle: s.heroTitle ?? '',
        heroSubtitle: s.heroSubtitle ?? '',
        heroCtaLabel: s.heroCtaLabel ?? '',
        heroCtaHref: s.heroCtaHref ?? '/products',
        heroImageUrl: s.heroImageUrl ?? '',
        heroFeaturedProductId: s.heroFeaturedProductId ?? '',
        compareTitle: s.compareTitle ?? '',
        compareSubtitle: s.compareSubtitle ?? '',
        beforeImageUrl: s.beforeImageUrl ?? '',
        beforeLabel: s.beforeLabel ?? '',
        afterImageUrl: s.afterImageUrl ?? '',
        afterLabel: s.afterLabel ?? '',
        whatsappNumber: s.whatsappNumber ?? '',
        instagramUrl: s.instagramUrl ?? '',
        tiktokUrl: s.tiktokUrl ?? '',
        metaPixelId: s.metaPixelId ?? '',
        tiktokPixelId: s.tiktokPixelId ?? '',
      })
    }
    if (cmsJson?.data?.faqs) setFaqs(cmsJson.data.faqs)
    if (cmsJson?.data?.reviews) setReviews(cmsJson.data.reviews)
    if (prodJson?.data?.products) {
      setProducts(
        prodJson.data.products.map((p: { id: string; name: string }) => ({
          id: p.id,
          name: p.name,
        }))
      )
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([fetch('/api/admin/cms'), fetch('/api/admin/products/v2')])
      .then(([cmsRes, prodRes]) => Promise.all([cmsRes.json(), prodRes.json()]))
      .then(([cmsJson, prodJson]) => {
        if (!active) return
        if (cmsJson?.data?.siteSettings) {
          const s = cmsJson.data.siteSettings
          setSettings({
            announcementText: s.announcementText ?? '',
            announcementEnabled: s.announcementEnabled ?? true,
            heroBadge: s.heroBadge ?? '',
            heroTitle: s.heroTitle ?? '',
            heroSubtitle: s.heroSubtitle ?? '',
            heroCtaLabel: s.heroCtaLabel ?? '',
            heroCtaHref: s.heroCtaHref ?? '/products',
            heroImageUrl: s.heroImageUrl ?? '',
            heroFeaturedProductId: s.heroFeaturedProductId ?? '',
            compareTitle: s.compareTitle ?? '',
            compareSubtitle: s.compareSubtitle ?? '',
            beforeImageUrl: s.beforeImageUrl ?? '',
            beforeLabel: s.beforeLabel ?? '',
            afterImageUrl: s.afterImageUrl ?? '',
            afterLabel: s.afterLabel ?? '',
            whatsappNumber: s.whatsappNumber ?? '',
            instagramUrl: s.instagramUrl ?? '',
            tiktokUrl: s.tiktokUrl ?? '',
            metaPixelId: s.metaPixelId ?? '',
            tiktokPixelId: s.tiktokPixelId ?? '',
          })
        }
        if (cmsJson?.data?.faqs) setFaqs(cmsJson.data.faqs)
        if (cmsJson?.data?.reviews) setReviews(cmsJson.data.reviews)
        if (prodJson?.data?.products) {
          setProducts(
            prodJson.data.products.map((p: { id: string; name: string }) => ({
              id: p.id,
              name: p.name,
            }))
          )
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const uploadCmsImage = async (
    file: File,
    folder: 'cms' | 'reviews',
    onDone: (url: string) => void
  ) => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('folder', folder)
    const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
    const json = await res.json()
    if (res.ok && json?.data?.url) onDone(json.data.url)
  }

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setNotice('')
    try {
      const res = await fetch('/api/admin/cms', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateSettings', payload: settings }),
      })
      if (res.ok) {
        setNotice('Configuration CMS & Pixels enregistrée !')
        setTimeout(() => setNotice(''), 3000)
      }
    } finally {
      setSaving(false)
    }
  }

  const addFaq = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!faqQ.trim() || !faqA.trim()) return
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'createFaq',
        payload: { question: faqQ, answer: faqA, sortOrder: faqs.length + 1 },
      }),
    })
    setFaqQ('')
    setFaqA('')
    await loadCms()
  }

  const addReview = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!revAuthor.trim()) return
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'createReview',
        payload: {
          authorName: revAuthor,
          wilayaName: revWilaya,
          rating: Number(revRating),
          title: revTitle,
          body: revBody,
          photoUrl: revPhoto || null,
          isApproved: true,
          isFeaturedHome: true,
        },
      }),
    })
    setRevAuthor('')
    setRevTitle('')
    setRevBody('')
    setRevPhoto('')
    await loadCms()
  }

  return (
    <div className="space-y-8">
      {/* ── CMS ACCUEIL + PIXELS ──────────────────────────────────── */}
      <form
        onSubmit={saveSettings}
        className="space-y-6 rounded-2xl border border-white/[0.08] bg-[#111114] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 className="text-base font-extrabold text-white">
              Accueil, Comparateur Avant/Après, Réseaux & Pixels
            </h2>
            <p className="text-xs text-zinc-400">
              Modifiez votre page d&apos;accueil en direct et configurez Meta Pixel / TikTok Pixel
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Enregistrement...' : 'Tout enregistrer'}
          </button>
        </div>

        {notice && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300">
            {notice}
          </div>
        )}

        {/* Announcement */}
        <div className="grid gap-3 rounded-xl border border-white/[0.06] bg-[#09090B] p-4 sm:grid-cols-12">
          <div className="sm:col-span-9">
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Barre d&apos;annonce en haut du site
            </label>
            <input
              type="text"
              value={settings.announcementText}
              onChange={(e) => setSettings((s) => ({ ...s, announcementText: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <label className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs font-semibold text-zinc-200">
              <input
                type="checkbox"
                checked={settings.announcementEnabled}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, announcementEnabled: e.target.checked }))
                }
                className="accent-[#3B82F6]"
              />
              Afficher la barre
            </label>
          </div>
        </div>

        {/* Hero */}
        <div className="grid gap-4 rounded-xl border border-white/[0.06] bg-[#09090B] p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Badge Hero</label>
            <input
              type="text"
              value={settings.heroBadge}
              onChange={(e) => setSettings((s) => ({ ...s, heroBadge: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Titre Hero</label>
            <input
              type="text"
              value={settings.heroTitle}
              onChange={(e) => setSettings((s) => ({ ...s, heroTitle: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Sous-titre Hero
            </label>
            <textarea
              rows={2}
              value={settings.heroSubtitle}
              onChange={(e) => setSettings((s) => ({ ...s, heroSubtitle: e.target.value }))}
              className="w-full rounded-xl border border-white/10 bg-[#111114] p-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Produit vedette Hero
            </label>
            <select
              value={settings.heroFeaturedProductId}
              onChange={(e) =>
                setSettings((s) => ({ ...s, heroFeaturedProductId: e.target.value }))
              }
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            >
              <option value="">Premier produit actif (automatique)</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Image Hero</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.heroImageUrl}
                onChange={(e) => setSettings((s) => ({ ...s, heroImageUrl: e.target.value }))}
                placeholder="URL image Hero..."
                className="h-10 flex-1 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
              />
              <label className="flex h-10 cursor-pointer items-center gap-1 rounded-xl border border-white/15 px-3 text-xs font-semibold text-zinc-200 hover:bg-white/10">
                <UploadCloud className="h-4 w-4 text-[#3B82F6]" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f)
                      uploadCmsImage(f, 'cms', (url) =>
                        setSettings((s) => ({ ...s, heroImageUrl: url }))
                      )
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Before / After Comparator */}
        <div className="grid gap-4 rounded-xl border border-white/[0.06] bg-[#09090B] p-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Titre Comparateur Avant/Après
            </label>
            <input
              type="text"
              value={settings.compareTitle}
              onChange={(e) => setSettings((s) => ({ ...s, compareTitle: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Sous-titre Comparateur
            </label>
            <input
              type="text"
              value={settings.compareSubtitle}
              onChange={(e) => setSettings((s) => ({ ...s, compareSubtitle: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Légende & Image AVANT
            </label>
            <input
              type="text"
              value={settings.beforeLabel}
              onChange={(e) => setSettings((s) => ({ ...s, beforeLabel: e.target.value }))}
              placeholder="Légende Avant"
              className="mb-2 h-9 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.beforeImageUrl}
                onChange={(e) => setSettings((s) => ({ ...s, beforeImageUrl: e.target.value }))}
                placeholder="URL image Avant"
                className="h-9 flex-1 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
              />
              <label className="flex h-9 cursor-pointer items-center rounded-xl border border-white/15 px-3 text-xs text-zinc-200">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f)
                      uploadCmsImage(f, 'cms', (url) =>
                        setSettings((s) => ({ ...s, beforeImageUrl: url }))
                      )
                  }}
                />
              </label>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Légende & Image APRÈS
            </label>
            <input
              type="text"
              value={settings.afterLabel}
              onChange={(e) => setSettings((s) => ({ ...s, afterLabel: e.target.value }))}
              placeholder="Légende Après"
              className="mb-2 h-9 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.afterImageUrl}
                onChange={(e) => setSettings((s) => ({ ...s, afterImageUrl: e.target.value }))}
                placeholder="URL image Après"
                className="h-9 flex-1 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
              />
              <label className="flex h-9 cursor-pointer items-center rounded-xl border border-white/15 px-3 text-xs text-zinc-200">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f)
                      uploadCmsImage(f, 'cms', (url) =>
                        setSettings((s) => ({ ...s, afterImageUrl: url }))
                      )
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        {/* Social & Ad Pixels */}
        <div className="grid gap-4 rounded-xl border border-white/[0.06] bg-[#09090B] p-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              WhatsApp (ex: 213791542762)
            </label>
            <input
              type="text"
              value={settings.whatsappNumber}
              onChange={(e) => setSettings((s) => ({ ...s, whatsappNumber: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">Instagram URL</label>
            <input
              type="url"
              value={settings.instagramUrl}
              onChange={(e) => setSettings((s) => ({ ...s, instagramUrl: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">TikTok URL</label>
            <input
              type="url"
              value={settings.tiktokUrl}
              onChange={(e) => setSettings((s) => ({ ...s, tiktokUrl: e.target.value }))}
              className="h-10 w-full rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-blue-300">
              Meta Pixel ID (Facebook / Instagram Ads)
            </label>
            <input
              type="text"
              value={settings.metaPixelId}
              onChange={(e) => setSettings((s) => ({ ...s, metaPixelId: e.target.value }))}
              placeholder="Ex: 123456789012345"
              className="h-10 w-full rounded-xl border border-blue-500/30 bg-[#111114] px-3 font-mono text-xs text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-blue-300">
              TikTok Pixel ID
            </label>
            <input
              type="text"
              value={settings.tiktokPixelId}
              onChange={(e) => setSettings((s) => ({ ...s, tiktokPixelId: e.target.value }))}
              placeholder="Ex: CABCDEFG123456"
              className="h-10 w-full rounded-xl border border-blue-500/30 bg-[#111114] px-3 font-mono text-xs text-white"
            />
          </div>
        </div>
      </form>

      {/* ── AVIS CLIENTS ──────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
        <h2 className="mb-4 text-base font-extrabold text-white">
          Avis clients Algérie (avec photos)
        </h2>
        <form
          onSubmit={addReview}
          className="mb-5 grid gap-3 rounded-xl border border-white/[0.06] bg-[#09090B] p-4 sm:grid-cols-6"
        >
          <input
            type="text"
            required
            value={revAuthor}
            onChange={(e) => setRevAuthor(e.target.value)}
            placeholder="Nom (ex: Amine B.)"
            className="h-10 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
          />
          <input
            type="text"
            value={revWilaya}
            onChange={(e) => setRevWilaya(e.target.value)}
            placeholder="Wilaya (ex: Alger)"
            className="h-10 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
          />
          <select
            value={revRating}
            onChange={(e) => setRevRating(e.target.value)}
            className="h-10 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
          >
            <option value="5">5 étoiles</option>
            <option value="4">4 étoiles</option>
            <option value="3">3 étoiles</option>
          </select>
          <input
            type="text"
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder="Titre"
            className="h-10 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
          />
          <div className="flex gap-1.5 sm:col-span-2">
            <input
              type="text"
              value={revPhoto}
              onChange={(e) => setRevPhoto(e.target.value)}
              placeholder="URL photo avis (optionnel)"
              className="h-10 flex-1 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
            />
            <label className="flex h-10 cursor-pointer items-center rounded-xl border border-white/15 px-3 text-xs text-zinc-200">
              Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadCmsImage(f, 'reviews', (url) => setRevPhoto(url))
                }}
              />
            </label>
          </div>
          <input
            type="text"
            value={revBody}
            onChange={(e) => setRevBody(e.target.value)}
            placeholder="Commentaire client..."
            className="h-10 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white sm:col-span-5"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#3B82F6] text-xs font-bold text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" /> Ajouter avis
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-4 text-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    {r.authorName} {r.wilayaName ? `· ${r.wilayaName}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-amber-400">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {r.rating}
                  </span>
                </div>
                {r.title && <p className="mt-1 font-semibold text-zinc-200">{r.title}</p>}
                {r.body && <p className="mt-1 text-zinc-400">{r.body}</p>}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: 'updateReview',
                        payload: {
                          id: r.id,
                          isApproved: !r.isApproved,
                          isFeaturedHome: !r.isApproved,
                        },
                      }),
                    })
                    await loadCms()
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    r.isApproved
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-300'
                  }`}
                >
                  {r.isApproved ? 'Publié' : 'Masqué'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/cms', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: 'deleteReview', payload: { id: r.id } }),
                    })
                    await loadCms()
                  }}
                  className="p-1 text-zinc-500 hover:text-[#EF4444]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── FAQ ────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-6">
        <h2 className="mb-4 text-base font-extrabold text-white">FAQ Accordéon</h2>
        <form onSubmit={addFaq} className="mb-4 grid gap-3 sm:grid-cols-12">
          <input
            type="text"
            required
            value={faqQ}
            onChange={(e) => setFaqQ(e.target.value)}
            placeholder="Question..."
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white sm:col-span-5"
          />
          <input
            type="text"
            required
            value={faqA}
            onChange={(e) => setFaqA(e.target.value)}
            placeholder="Réponse..."
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white sm:col-span-5"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl bg-[#3B82F6] text-xs font-bold text-white hover:bg-blue-500 sm:col-span-2"
          >
            <Plus className="h-4 w-4" /> Ajouter
          </button>
        </form>

        <div className="space-y-2">
          {faqs.map((f) => (
            <div
              key={f.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5 text-xs"
            >
              <div>
                <p className="font-bold text-white">{f.question}</p>
                <p className="mt-1 text-zinc-400">{f.answer}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch('/api/admin/cms', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'deleteFaq', payload: { id: f.id } }),
                  })
                  await loadCms()
                }}
                className="shrink-0 p-1 text-zinc-500 hover:text-[#EF4444]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
