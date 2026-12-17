'use client'

import { useEffect, useState } from 'react'
import {
  Plus,
  Copy,
  Pencil,
  Trash2,
  UploadCloud,
  ArrowUp,
  ArrowDown,
  X,
  Save,
  Search,
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils/format'

interface Category {
  id: string
  name: string
  slug: string
}

interface VariantOptionDraft {
  label: string
  colorHex: string
  imageUrl: string
  priceDelta: number
}

interface VariantGroupDraft {
  name: string
  type: 'COLOR' | 'SELECT' | 'TOGGLE'
  options: VariantOptionDraft[]
}

interface PackDraft {
  label: string
  quantity: number
  packPrice: number
  badge: string
}

interface AdminProduct {
  id: string
  name: string
  slug: string
  description: string | null
  categoryId: string
  category: { id: string; name: string }
  basePrice: number
  salePrice: number | null
  sku: string
  stockQuantity: number
  stockStatus: string
  badge: string | null
  videoUrl: string | null
  isNewArrival: boolean
  isBestSeller: boolean
  isActive: boolean
  images: Array<{ id: string; url: string; altText: string | null }>
  variantGroups: Array<{
    name: string
    type: string
    options: Array<{
      label: string
      colorHex: string | null
      imageUrl: string | null
      priceDelta: number
    }>
  }>
  packs: Array<{ label: string; quantity: number; packPrice: number; badge: string | null }>
  crossSellIds: string[]
}

export default function ProductsTab() {
  const [products, setProducts] = useState<AdminProduct[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [newCategoryName, setNewCategoryName] = useState('')

  // Editor modal state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showEditor, setShowEditor] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  // Form fields
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [basePrice, setBasePrice] = useState('')
  const [salePrice, setSalePrice] = useState('')
  const [sku, setSku] = useState('')
  const [stockQuantity, setStockQuantity] = useState('20')
  const [stockStatus, setStockStatus] = useState('IN_STOCK')
  const [badge, setBadge] = useState('')
  const [isNewArrival, setIsNewArrival] = useState(false)
  const [isBestSeller, setIsBestSeller] = useState(false)
  const [isActive, setIsActive] = useState(true)
  const [description, setDescription] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [images, setImages] = useState<Array<{ url: string; altText?: string }>>([])
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [variantGroups, setVariantGroups] = useState<VariantGroupDraft[]>([])
  const [packs, setPacks] = useState<PackDraft[]>([])
  const [crossSellIds, setCrossSellIds] = useState<string[]>([])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/products/v2')
      const json = await res.json()
      if (json?.data) {
        setProducts(json.data.products)
        setCategories(json.data.categories)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetch('/api/admin/products/v2')
      .then((res) => res.json())
      .then((json) => {
        if (!active) return
        if (json?.data) {
          setProducts(json.data.products)
          setCategories(json.data.categories)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const openCreate = () => {
    setEditingId(null)
    setName('')
    setCategoryId(categories[0]?.id ?? '')
    setBasePrice('')
    setSalePrice('')
    setSku('')
    setStockQuantity('20')
    setStockStatus('IN_STOCK')
    setBadge('')
    setIsNewArrival(true)
    setIsBestSeller(false)
    setIsActive(true)
    setDescription('')
    setVideoUrl('')
    setImages([])
    setVariantGroups([])
    setPacks([])
    setCrossSellIds([])
    setShowEditor(true)
  }

  const openEdit = (p: AdminProduct) => {
    setEditingId(p.id)
    setName(p.name)
    setCategoryId(p.categoryId)
    setBasePrice(String(p.basePrice))
    setSalePrice(p.salePrice !== null ? String(p.salePrice) : '')
    setSku(p.sku)
    setStockQuantity(String(p.stockQuantity))
    setStockStatus(p.stockStatus || 'IN_STOCK')
    setBadge(p.badge ?? '')
    setIsNewArrival(p.isNewArrival)
    setIsBestSeller(p.isBestSeller)
    setIsActive(p.isActive)
    setDescription(p.description ?? '')
    setVideoUrl(p.videoUrl ?? '')
    setImages(p.images.map((i) => ({ url: i.url, altText: i.altText ?? p.name })))
    setVariantGroups(
      p.variantGroups.map((g) => ({
        name: g.name,
        type: (g.type as 'COLOR' | 'SELECT' | 'TOGGLE') || 'SELECT',
        options: g.options.map((o) => ({
          label: o.label,
          colorHex: o.colorHex ?? '#3B82F6',
          imageUrl: o.imageUrl ?? '',
          priceDelta: o.priceDelta,
        })),
      }))
    )
    setPacks(
      p.packs.map((pk) => ({
        label: pk.label,
        quantity: pk.quantity,
        packPrice: pk.packPrice,
        badge: pk.badge ?? '',
      }))
    )
    setCrossSellIds(p.crossSellIds ?? [])
    setShowEditor(true)
  }

  const uploadMedia = async (file: File, folder: 'products' | 'videos') => {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('folder', folder)
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
      const json = await res.json()
      if (res.ok && json?.data?.url) {
        if (folder === 'videos') {
          setVideoUrl(json.data.url)
        } else {
          setImages((prev) => [...prev, { url: json.data.url, altText: name || 'Produit' }])
        }
      }
    } finally {
      setUploading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        name,
        categoryId,
        basePrice: Number(basePrice),
        salePrice: salePrice ? Number(salePrice) : null,
        sku: sku.trim() || undefined,
        stockQuantity: Number(stockQuantity || 0),
        stockStatus,
        badge: badge || null,
        isNewArrival,
        isBestSeller,
        isActive,
        description,
        videoUrl: videoUrl.trim() || null,
        images,
        variantGroups,
        packs,
        crossSellIds,
      }

      const res = await fetch(
        editingId ? `/api/admin/products/${editingId}/v2` : '/api/admin/products/v2',
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      )

      if (res.ok) {
        setShowEditor(false)
        await loadData()
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDuplicate = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}/v2`, { method: 'POST' })
    if (res.ok) await loadData()
  }

  const handleToggleActive = async (p: AdminProduct) => {
    const res = await fetch(`/api/admin/products/${p.id}/v2`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !p.isActive }),
    })
    if (res.ok) await loadData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer (ou désactiver) ce produit ?')) return
    const res = await fetch(`/api/admin/products/${id}/v2`, { method: 'DELETE' })
    if (res.ok) await loadData()
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCategoryName.trim()) return
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newCategoryName.trim() }),
    })
    if (res.ok) {
      setNewCategoryName('')
      await loadData()
    }
  }

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Top toolbar + quick category add */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#111114] p-4">
        <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un produit ou SKU..."
            className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3 pl-9 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <form onSubmit={handleAddCategory} className="flex items-center gap-2">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Nouvelle catégorie..."
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-200 hover:bg-white/10"
          >
            + Catégorie
          </button>
        </form>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#3B82F6] px-4 text-xs font-bold text-white hover:bg-blue-500"
        >
          <Plus className="h-4 w-4" /> Nouveau Produit
        </button>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="py-12 text-center text-xs text-zinc-400">Chargement du catalogue...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col rounded-2xl border bg-[#111114] p-4 ${
                p.isActive ? 'border-white/[0.08]' : 'border-red-500/20 opacity-65'
              }`}
            >
              <div className="flex gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-950">
                  {p.images[0]?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.images[0].url}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[10px] text-zinc-600">
                      3D
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#3B82F6] uppercase">
                      {p.category.name}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500">{p.sku}</span>
                  </div>
                  <h3 className="truncate text-sm font-bold text-white">{p.name}</h3>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-sm font-extrabold text-white">
                      {formatCurrency(p.salePrice ?? p.basePrice)}
                    </span>
                    {p.salePrice && (
                      <span className="text-xs text-zinc-500 line-through">
                        {formatCurrency(p.basePrice)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-zinc-300">
                  {p.variantGroups.length} groupe(s) variantes
                </span>
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-zinc-300">
                  {p.packs.length} pack(s)
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 ${
                    p.stockStatus === 'OUT_OF_STOCK'
                      ? 'bg-red-500/15 text-red-400'
                      : 'bg-emerald-500/15 text-emerald-400'
                  }`}
                >
                  {p.stockStatus === 'OUT_OF_STOCK'
                    ? 'Rupture'
                    : p.stockStatus === 'LOW_STOCK'
                      ? 'Stock limité'
                      : 'En stock'}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-white/5 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#3B82F6]" /> Modifier
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(p.id)}
                  className="rounded-xl border border-white/10 p-2 text-zinc-300 hover:bg-white/10"
                  title="Dupliquer"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(p)}
                  className="rounded-xl border border-white/10 px-2.5 py-2 text-[11px] font-semibold text-zinc-300 hover:bg-white/10"
                >
                  {p.isActive ? 'Désactiver' : 'Activer'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="rounded-xl border border-white/10 p-2 text-zinc-400 hover:border-red-500/40 hover:text-[#EF4444]"
                  title="Supprimer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── MODAL ÉDITION / CRÉATION PRODUIT ──────────────────────── */}
      {showEditor && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="my-6 w-full max-w-4xl space-y-6 rounded-3xl border border-white/15 bg-[#111114] p-6 text-zinc-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="text-lg font-black text-white">
                {editingId ? 'Modifier le produit' : 'Nouveau produit'}
              </h2>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* General info */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Nom du produit *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Catégorie *
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Prix normal / barré (DA) *
                </label>
                <input
                  type="number"
                  required
                  value={basePrice}
                  onChange={(e) => setBasePrice(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Prix promo (DA, optionnel)
                </label>
                <input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  placeholder="Laisser vide si pas de promo"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Statut stock
                </label>
                <select
                  value={stockStatus}
                  onChange={(e) => setStockStatus(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white"
                >
                  <option value="IN_STOCK">En stock</option>
                  <option value="LOW_STOCK">Stock limité</option>
                  <option value="OUT_OF_STOCK">Rupture</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Badge principal
                </label>
                <select
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white"
                >
                  <option value="">Aucun</option>
                  <option value="BEST_SELLER">Best-seller</option>
                  <option value="NEW">Nouveau</option>
                  <option value="PROMO">Promo</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-5 text-xs font-semibold text-zinc-300">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isNewArrival}
                  onChange={(e) => setIsNewArrival(e.target.checked)}
                  className="accent-[#3B82F6]"
                />
                Section Nouveautés
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isBestSeller}
                  onChange={(e) => setIsBestSeller(e.target.checked)}
                  className="accent-[#3B82F6]"
                />
                Section Best-sellers
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#3B82F6]"
                />
                Produit visible en boutique
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#09090B] p-3 text-sm text-white"
              />
            </div>

            {/* Multi-images + Video */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#09090B] p-4">
              <p className="text-xs font-bold text-zinc-300 uppercase">Photos & Vidéo courte</p>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#3B82F6] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-500">
                  <UploadCloud className="h-4 w-4" />
                  {uploading ? 'Envoi...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) uploadMedia(f, 'products')
                    }}
                  />
                </label>
                <div className="flex flex-1 gap-2">
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Ou coller une URL photo..."
                    className="h-9 flex-1 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!imageUrlInput.trim()) return
                      setImages((prev) => [...prev, { url: imageUrlInput.trim(), altText: name }])
                      setImageUrlInput('')
                    }}
                    className="rounded-xl border border-white/15 px-3 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    + URL
                  </button>
                </div>
              </div>

              {images.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {images.map((img, idx) => (
                    <div
                      key={`${img.url}-${idx}`}
                      className="rounded-xl border border-white/10 bg-[#111114] p-2"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt={img.altText ?? ''}
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                      <div className="mt-1.5 flex items-center justify-between text-xs">
                        <span className="text-[10px] text-zinc-400">
                          {idx === 0 ? 'Principale' : `#${idx + 1}`}
                        </span>
                        <div className="flex gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setImages((prev) => {
                                  const copy = [...prev]
                                  ;[copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]]
                                  return copy
                                })
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                          )}
                          {idx < images.length - 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setImages((prev) => {
                                  const copy = [...prev]
                                  ;[copy[idx + 1], copy[idx]] = [copy[idx], copy[idx + 1]]
                                  return copy
                                })
                              }
                              className="p-1 text-zinc-400 hover:text-white"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-zinc-400 hover:text-[#EF4444]"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <input
                  type="text"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="URL vidéo courte MP4/WebM (optionnel)"
                  className="h-9 flex-1 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs text-white"
                />
                <label className="cursor-pointer rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10">
                  Upload MP4
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) uploadMedia(f, 'videos')
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Flexible Variant Builder */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#09090B] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-zinc-300 uppercase">
                  Constructeur de Variantes (Couleur, Fixation, Map...)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setVariantGroups((prev) => [
                      ...prev,
                      {
                        name: 'Couleur',
                        type: 'COLOR',
                        options: [
                          { label: 'Noir Mat', colorHex: '#18181B', imageUrl: '', priceDelta: 0 },
                        ],
                      },
                    ])
                  }
                  className="rounded-lg bg-blue-500/15 px-3 py-1.5 text-xs font-bold text-[#3B82F6] hover:bg-blue-500/25"
                >
                  + Ajouter un groupe
                </button>
              </div>

              {variantGroups.map((grp, gIdx) => (
                <div
                  key={gIdx}
                  className="space-y-2 rounded-xl border border-white/10 bg-[#111114] p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={grp.name}
                      onChange={(e) =>
                        setVariantGroups((prev) =>
                          prev.map((g, i) => (i === gIdx ? { ...g, name: e.target.value } : g))
                        )
                      }
                      placeholder="Nom groupe (ex: Couleur)"
                      className="h-9 flex-1 rounded-lg border border-white/10 bg-[#09090B] px-3 text-xs font-bold text-white"
                    />
                    <select
                      value={grp.type}
                      onChange={(e) =>
                        setVariantGroups((prev) =>
                          prev.map((g, i) =>
                            i === gIdx
                              ? { ...g, type: e.target.value as 'COLOR' | 'SELECT' | 'TOGGLE' }
                              : g
                          )
                        )
                      }
                      className="h-9 rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
                    >
                      <option value="COLOR">Couleur (Pastilles)</option>
                      <option value="SELECT">Options (Boutons)</option>
                      <option value="TOGGLE">Option Oui/Non</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setVariantGroups((prev) => prev.filter((_, i) => i !== gIdx))}
                      className="p-1.5 text-zinc-400 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5 pl-2">
                    {grp.options.map((opt, oIdx) => (
                      <div key={oIdx} className="flex flex-wrap items-center gap-2">
                        {grp.type === 'COLOR' && (
                          <input
                            type="color"
                            value={opt.colorHex || '#3B82F6'}
                            onChange={(e) =>
                              setVariantGroups((prev) =>
                                prev.map((g, i) =>
                                  i === gIdx
                                    ? {
                                        ...g,
                                        options: g.options.map((o, j) =>
                                          j === oIdx ? { ...o, colorHex: e.target.value } : o
                                        ),
                                      }
                                    : g
                                )
                              )
                            }
                            className="h-8 w-8 cursor-pointer rounded border border-white/15 bg-transparent"
                          />
                        )}
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) =>
                            setVariantGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx
                                  ? {
                                      ...g,
                                      options: g.options.map((o, j) =>
                                        j === oIdx ? { ...o, label: e.target.value } : o
                                      ),
                                    }
                                  : g
                              )
                            )
                          }
                          placeholder="Option (ex: Rouge)"
                          className="h-8 flex-1 rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          value={opt.priceDelta}
                          onChange={(e) =>
                            setVariantGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx
                                  ? {
                                      ...g,
                                      options: g.options.map((o, j) =>
                                        j === oIdx
                                          ? { ...o, priceDelta: Number(e.target.value) }
                                          : o
                                      ),
                                    }
                                  : g
                              )
                            )
                          }
                          placeholder="+DA"
                          className="h-8 w-24 rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={opt.imageUrl}
                          onChange={(e) =>
                            setVariantGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx
                                  ? {
                                      ...g,
                                      options: g.options.map((o, j) =>
                                        j === oIdx ? { ...o, imageUrl: e.target.value } : o
                                      ),
                                    }
                                  : g
                              )
                            )
                          }
                          placeholder="URL image liée (optionnel)"
                          className="h-8 flex-1 rounded-lg border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setVariantGroups((prev) =>
                              prev.map((g, i) =>
                                i === gIdx
                                  ? { ...g, options: g.options.filter((_, j) => j !== oIdx) }
                                  : g
                              )
                            )
                          }
                          className="p-1 text-zinc-500 hover:text-[#EF4444]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setVariantGroups((prev) =>
                          prev.map((g, i) =>
                            i === gIdx
                              ? {
                                  ...g,
                                  options: [
                                    ...g.options,
                                    { label: '', colorHex: '#3B82F6', imageUrl: '', priceDelta: 0 },
                                  ],
                                }
                              : g
                          )
                        )
                      }
                      className="text-xs font-semibold text-[#3B82F6] hover:underline"
                    >
                      + Ajouter une option
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Tiered Packs */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-[#09090B] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-zinc-300 uppercase">
                  Packs Dégressifs (ex: x10, x20, x30)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setPacks((prev) => [
                      ...prev,
                      { label: 'Pack x10', quantity: 10, packPrice: 1000, badge: '' },
                    ])
                  }
                  className="rounded-lg bg-blue-500/15 px-3 py-1.5 text-xs font-bold text-[#3B82F6] hover:bg-blue-500/25"
                >
                  + Ajouter un pack
                </button>
              </div>
              {packs.map((pk, idx) => (
                <div key={idx} className="grid grid-cols-12 items-center gap-2">
                  <input
                    type="text"
                    value={pk.label}
                    onChange={(e) =>
                      setPacks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                      )
                    }
                    placeholder="Label"
                    className="col-span-4 h-9 rounded-lg border border-white/10 bg-[#111114] px-2.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={pk.quantity}
                    onChange={(e) =>
                      setPacks((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, quantity: Number(e.target.value) } : x
                        )
                      )
                    }
                    placeholder="Qté"
                    className="col-span-2 h-9 rounded-lg border border-white/10 bg-[#111114] px-2.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    value={pk.packPrice}
                    onChange={(e) =>
                      setPacks((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, packPrice: Number(e.target.value) } : x
                        )
                      )
                    }
                    placeholder="Prix DA"
                    className="col-span-3 h-9 rounded-lg border border-white/10 bg-[#111114] px-2.5 text-xs text-white"
                  />
                  <input
                    type="text"
                    value={pk.badge}
                    onChange={(e) =>
                      setPacks((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, badge: e.target.value } : x))
                      )
                    }
                    placeholder="Badge (Populaire)"
                    className="col-span-2 h-9 rounded-lg border border-white/10 bg-[#111114] px-2.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setPacks((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 flex justify-center text-zinc-500 hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Cross-sells */}
            <div className="space-y-2 rounded-2xl border border-white/10 bg-[#09090B] p-4">
              <p className="text-xs font-bold text-zinc-300 uppercase">
                Produits recommandés en Cross-sell (+0 DA livraison)
              </p>
              <div className="flex flex-wrap gap-2">
                {products
                  .filter((p) => p.id !== editingId)
                  .map((p) => {
                    const checked = crossSellIds.includes(p.id)
                    return (
                      <label
                        key={p.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs ${
                          checked
                            ? 'border-[#3B82F6] bg-blue-500/15 text-white'
                            : 'border-white/10 bg-[#111114] text-zinc-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setCrossSellIds((prev) =>
                              e.target.checked ? [...prev, p.id] : prev.filter((x) => x !== p.id)
                            )
                          }
                          className="accent-[#3B82F6]"
                        />
                        {p.name}
                      </label>
                    )
                  })}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="rounded-xl border border-white/15 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:bg-white/5"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Enregistrement...' : 'Enregistrer le produit'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
