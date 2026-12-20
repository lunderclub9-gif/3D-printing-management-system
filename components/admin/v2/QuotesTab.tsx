'use client'

import { useEffect, useState } from 'react'
import { Download, Eye, Save, RefreshCw, Printer } from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa'
import ModelViewer3D from '@/components/3d/ModelViewer3D'
import { formatCurrency, formatDate } from '@/lib/utils/format'

export interface AdminQuote {
  id: string
  quoteCode: string
  customerName: string
  customerPhone: string
  wilayaName: string | null
  commune: string | null
  fileName: string
  fileUrl: string
  fileFormat: string
  fileSizeBytes: number
  material: string
  color: string | null
  infillPercent: number
  finish: string | null
  dimensionsNotes: string | null
  estimatedPrice: number | null
  quotedPrice: number | null
  status: string
  adminNotes: string | null
  createdAt: string
}

const QUOTE_STATUSES = [
  { value: 'NEW', label: 'Nouveau' },
  { value: 'QUOTED', label: 'Devis envoyé' },
  { value: 'ACCEPTED', label: 'Accepté' },
  { value: 'PRINTING', label: 'En impression' },
  { value: 'COMPLETED', label: 'Terminé' },
  { value: 'CANCELLED', label: 'Annulé' },
]

export default function QuotesTab({
  onPrintQuote,
}: {
  onPrintQuote?: (quote: AdminQuote) => void
}) {
  const [quotes, setQuotes] = useState<AdminQuote[]>([])
  const [selected, setSelected] = useState<AdminQuote | null>(null)
  const [loading, setLoading] = useState(true)
  const [quotedPrice, setQuotedPrice] = useState('')
  const [status, setStatus] = useState('NEW')
  const [adminNotes, setAdminNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const applyQuoteDraft = (q: AdminQuote | null) => {
    if (!q) return
    setQuotedPrice(
      q.quotedPrice !== null
        ? String(q.quotedPrice)
        : q.estimatedPrice !== null
          ? String(q.estimatedPrice)
          : ''
    )
    setStatus(q.status)
    setAdminNotes(q.adminNotes ?? '')
  }

  const selectQuote = (q: AdminQuote) => {
    setSelected(q)
    applyQuoteDraft(q)
  }

  const loadQuotes = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/quotes')
      const json = await res.json()
      if (json?.data) {
        setQuotes(json.data)
        const nextSel = selected
          ? (json.data.find((q: AdminQuote) => q.id === selected.id) ?? json.data[0] ?? null)
          : (json.data[0] ?? null)
        setSelected(nextSel)
        applyQuoteDraft(nextSel)
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    fetch('/api/admin/quotes')
      .then((res) => res.json())
      .then((json) => {
        if (!active || !json?.data) return
        setQuotes(json.data)
        const first = json.data[0] ?? null
        setSelected(first)
        applyQuoteDraft(first)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSave = async () => {
    if (!selected) return
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/quotes/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          quotedPrice: quotedPrice ? Number(quotedPrice) : null,
          adminNotes: adminNotes.trim() || null,
        }),
      })
      if (res.ok) await loadQuotes()
    } finally {
      setSaving(false)
    }
  }

  const buildWhatsAppQuote = (q: AdminQuote) => {
    const digits = q.customerPhone.replace(/[^\d]/g, '')
    const intl = digits.startsWith('0') ? `213${digits.slice(1)}` : digits
    const price = quotedPrice || q.quotedPrice || q.estimatedPrice || ''
    const msg = `Salam ${q.customerName}, voici votre devis Lunder's 3D Studio (${q.quoteCode}) pour "${q.fileName}" (${q.material}, ${q.color ?? 'Standard'}, remplissage ${q.infillPercent}%) : ${price ? `${price} DA` : 'à confirmer'}.`
    return `https://wa.me/${intl}?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-400">{quotes.length} demande(s) Sur Mesure 3D</p>
        <button
          type="button"
          onClick={loadQuotes}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111114] px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/5"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Actualiser
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* List */}
        <div className="space-y-2.5 lg:col-span-5">
          {loading ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-8 text-center text-xs text-zinc-400">
              Chargement des devis...
            </div>
          ) : quotes.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-8 text-center text-xs text-zinc-400">
              Aucune demande Sur Mesure reçue pour le moment.
            </div>
          ) : (
            quotes.map((q) => (
              <div
                key={q.id}
                onClick={() => selectQuote(q)}
                className={`cursor-pointer rounded-2xl border p-4 transition ${
                  selected?.id === q.id
                    ? 'border-[#3B82F6] bg-blue-500/10'
                    : 'border-white/[0.08] bg-[#111114] hover:border-white/20'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-xs font-black text-[#3B82F6]">
                      {q.quoteCode}
                    </span>
                    <p className="mt-0.5 truncate text-sm font-bold text-white">{q.fileName}</p>
                    <p className="text-xs text-zinc-400">
                      {q.customerName} · {q.customerPhone}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-zinc-200">
                      {QUOTE_STATUSES.find((s) => s.value === q.status)?.label ?? q.status}
                    </span>
                    <p className="mt-1.5 text-xs font-bold text-white">
                      {q.quotedPrice
                        ? formatCurrency(q.quotedPrice)
                        : q.estimatedPrice
                          ? `~${formatCurrency(q.estimatedPrice)}`
                          : 'À chiffrer'}
                    </p>
                    <p className="text-[10px] text-zinc-500">{formatDate(q.createdAt)}</p>
                    {onPrintQuote && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onPrintQuote(q)
                        }}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2 py-1 text-[10px] font-bold text-zinc-200 transition hover:border-[#3B82F6] hover:bg-[#3B82F6]/15 hover:text-white"
                      >
                        🖨️ Imprimer bon
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* 3D Preview + Quote Management */}
        <div className="lg:col-span-7">
          {!selected ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-12 text-center text-xs text-zinc-500">
              Sélectionnez une demande pour visualiser le modèle 3D et répondre au client.
            </div>
          ) : (
            <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-sm font-black text-[#3B82F6]">
                    {selected.quoteCode}
                  </span>
                  <h3 className="text-base font-extrabold text-white">{selected.fileName}</h3>
                  <p className="text-xs text-zinc-400">
                    {selected.material} · {selected.color ?? 'Standard'} · Infill{' '}
                    {selected.infillPercent}% · {(selected.fileSizeBytes / 1024 / 1024).toFixed(2)}{' '}
                    Mo
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {onPrintQuote && (
                    <button
                      type="button"
                      onClick={() => onPrintQuote(selected)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-[#3B82F6]/15 px-3 py-2 text-xs font-bold text-[#93C5FD] transition hover:bg-[#3B82F6] hover:text-white"
                    >
                      <Printer className="h-3.5 w-3.5" /> Imprimer bon
                    </button>
                  )}
                  <a
                    href={`/api/admin/quotes/${selected.id}/file?download=1`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#09090B] px-3 py-2 text-xs font-bold text-white hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5 text-[#3B82F6]" /> Télécharger{' '}
                    {selected.fileFormat}
                  </a>
                  <a
                    href={buildWhatsAppQuote(selected)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    <FaWhatsapp className="h-3.5 w-3.5" /> Envoyer devis WhatsApp
                  </a>
                </div>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-zinc-400 uppercase">
                  <Eye className="h-3.5 w-3.5 text-[#3B82F6]" /> Aperçu 3D interactif
                </p>
                <ModelViewer3D
                  url={`/api/admin/quotes/${selected.id}/file`}
                  fileName={selected.fileName}
                  heightClass="h-[280px]"
                />
              </div>

              {selected.dimensionsNotes && (
                <div className="rounded-xl border border-white/[0.06] bg-[#09090B] p-3 text-xs text-zinc-300">
                  <strong className="text-zinc-400">Remarques client :</strong>{' '}
                  {selected.dimensionsNotes}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Prix du devis (DA)
                  </label>
                  <input
                    type="number"
                    value={quotedPrice}
                    onChange={(e) => setQuotedPrice(e.target.value)}
                    placeholder="Ex: 2500"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm font-bold text-white focus:border-[#3B82F6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">Statut</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                  >
                    {QUOTE_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-300">
                  Notes internes
                </label>
                <input
                  type="text"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Temps d'impression estimé, remarques..."
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-2 rounded-xl bg-[#3B82F6] px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Enregistrement...' : 'Enregistrer le devis'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
