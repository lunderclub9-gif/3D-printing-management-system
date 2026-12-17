'use client'

import { useEffect, useState } from 'react'
import { Plus, Save, Search, Trash2, Tag } from 'lucide-react'
import { formatCurrency } from '@/lib/utils/format'

interface WilayaRow {
  code: number
  nameFr: string
  stopDeskFee: number
  homeDeliveryFee: number
  freeShippingThreshold: number | null
  isActive: boolean
}

interface PromoRow {
  id: string
  code: string
  discountType: string
  discountValue: number
  minOrderAmount: number | null
  maxUses: number | null
  usedCount: number
  expiresAt: string | null
  isActive: boolean
}

export default function ShippingPromosTab() {
  const [wilayas, setWilayas] = useState<WilayaRow[]>([])
  const [promos, setPromos] = useState<PromoRow[]>([])
  const [search, setSearch] = useState('')
  const [savingWilayas, setSavingWilayas] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')

  // New promo form
  const [newCode, setNewCode] = useState('')
  const [newType, setNewType] = useState<'PERCENT' | 'FIXED'>('PERCENT')
  const [newValue, setNewValue] = useState('10')
  const [newMinOrder, setNewMinOrder] = useState('')
  const [newMaxUses, setNewMaxUses] = useState('')
  const [newExpires, setNewExpires] = useState('')

  const loadAll = async () => {
    const [wRes, pRes] = await Promise.all([
      fetch('/api/admin/wilayas'),
      fetch('/api/admin/promos'),
    ])
    const [wJson, pJson] = await Promise.all([wRes.json(), pRes.json()])
    if (wJson?.data) setWilayas(wJson.data)
    if (pJson?.data) setPromos(pJson.data)
  }

  useEffect(() => {
    let active = true
    Promise.all([fetch('/api/admin/wilayas'), fetch('/api/admin/promos')])
      .then(([wRes, pRes]) => Promise.all([wRes.json(), pRes.json()]))
      .then(([wJson, pJson]) => {
        if (!active) return
        if (wJson?.data) setWilayas(wJson.data)
        if (pJson?.data) setPromos(pJson.data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const updateWilayaField = (code: number, patch: Partial<WilayaRow>) => {
    setWilayas((prev) => prev.map((w) => (w.code === code ? { ...w, ...patch } : w)))
  }

  const saveAllWilayas = async () => {
    setSavingWilayas(true)
    setSavedNotice('')
    try {
      const res = await fetch('/api/admin/wilayas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(wilayas),
      })
      if (res.ok) {
        setSavedNotice('Tarifs des 58 wilayas enregistrés !')
        setTimeout(() => setSavedNotice(''), 3000)
      }
    } finally {
      setSavingWilayas(false)
    }
  }

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCode.trim()) return
    const res = await fetch('/api/admin/promos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: newCode.trim().toUpperCase(),
        discountType: newType,
        discountValue: Number(newValue),
        minOrderAmount: newMinOrder ? Number(newMinOrder) : null,
        maxUses: newMaxUses ? Number(newMaxUses) : null,
        expiresAt: newExpires || null,
      }),
    })
    if (res.ok) {
      setNewCode('')
      setNewMinOrder('')
      setNewMaxUses('')
      setNewExpires('')
      await loadAll()
    }
  }

  const togglePromo = async (p: PromoRow) => {
    await fetch(`/api/admin/promos/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !p.isActive }),
    })
    await loadAll()
  }

  const deletePromo = async (id: string) => {
    await fetch(`/api/admin/promos/${id}`, { method: 'DELETE' })
    await loadAll()
  }

  const filteredWilayas = wilayas.filter(
    (w) =>
      w.nameFr.toLowerCase().includes(search.toLowerCase()) ||
      String(w.code).padStart(2, '0').includes(search)
  )

  return (
    <div className="space-y-8">
      {/* ── CODES PROMO ───────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
        <h2 className="mb-4 flex items-center gap-2 text-base font-extrabold text-white">
          <Tag className="h-4 w-4 text-[#3B82F6]" /> Codes Promo
        </h2>

        <form onSubmit={createPromo} className="mb-5 grid gap-3 sm:grid-cols-6">
          <input
            type="text"
            required
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase())}
            placeholder="CODE (ex: RAMADAN15)"
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs font-bold text-white uppercase"
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as 'PERCENT' | 'FIXED')}
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
          >
            <option value="PERCENT">Pourcentage (%)</option>
            <option value="FIXED">Montant fixe (DA)</option>
          </select>
          <input
            type="number"
            required
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="Valeur"
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white"
          />
          <input
            type="number"
            value={newMinOrder}
            onChange={(e) => setNewMinOrder(e.target.value)}
            placeholder="Min DA (opt.)"
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-3 text-xs text-white"
          />
          <input
            type="date"
            value={newExpires}
            onChange={(e) => setNewExpires(e.target.value)}
            className="h-10 rounded-xl border border-white/10 bg-[#09090B] px-2.5 text-xs text-white"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#3B82F6] text-xs font-bold text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" /> Créer
          </button>
        </form>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {promos.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5 text-xs"
            >
              <div>
                <span className="font-mono text-sm font-black text-[#3B82F6]">{p.code}</span>
                <p className="mt-0.5 font-semibold text-white">
                  {p.discountType === 'PERCENT'
                    ? `-${p.discountValue}%`
                    : `-${formatCurrency(p.discountValue)}`}
                  {p.minOrderAmount ? ` · Min ${formatCurrency(p.minOrderAmount)}` : ''}
                </p>
                <p className="text-[11px] text-zinc-400">
                  Utilisations : {p.usedCount}
                  {p.maxUses ? ` / ${p.maxUses}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => togglePromo(p)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    p.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {p.isActive ? 'Actif' : 'Inactif'}
                </button>
                <button
                  type="button"
                  onClick={() => deletePromo(p.id)}
                  className="p-1.5 text-zinc-500 hover:text-[#EF4444]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── TARIFS 58 WILAYAS ─────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-white">
              Tarifs de livraison · 58 Wilayas
            </h2>
            <p className="text-xs text-zinc-400">
              Modifiez Stop Desk, À domicile ou le seuil de livraison gratuite (en DA)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer wilaya..."
                className="h-10 rounded-xl border border-white/10 bg-[#09090B] pr-3 pl-9 text-xs text-white"
              />
            </div>
            <button
              type="button"
              disabled={savingWilayas}
              onClick={saveAllWilayas}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#3B82F6] px-4 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingWilayas ? 'Enregistrement...' : 'Enregistrer les 58 wilayas'}
            </button>
          </div>
        </div>

        {savedNotice && (
          <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300">
            {savedNotice}
          </div>
        )}

        <div className="max-h-[540px] overflow-auto rounded-xl border border-white/[0.06]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[#09090B] text-zinc-400 uppercase">
              <tr>
                <th className="px-3 py-3">Code</th>
                <th className="px-3 py-3">Wilaya</th>
                <th className="px-3 py-3">Stop Desk (DA)</th>
                <th className="px-3 py-3">Domicile (DA)</th>
                <th className="px-3 py-3">Seuil Gratuit (DA)</th>
                <th className="px-3 py-3 text-center">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredWilayas.map((w) => (
                <tr key={w.code} className="hover:bg-white/[0.02]">
                  <td className="px-3 py-2 font-mono font-bold text-[#3B82F6]">
                    {String(w.code).padStart(2, '0')}
                  </td>
                  <td className="px-3 py-2 font-semibold text-white">{w.nameFr}</td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={w.stopDeskFee}
                      onChange={(e) =>
                        updateWilayaField(w.code, { stopDeskFee: Number(e.target.value) })
                      }
                      className="h-8 w-24 rounded-lg border border-white/10 bg-[#09090B] px-2 text-xs text-white"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={w.homeDeliveryFee}
                      onChange={(e) =>
                        updateWilayaField(w.code, { homeDeliveryFee: Number(e.target.value) })
                      }
                      className="h-8 w-24 rounded-lg border border-white/10 bg-[#09090B] px-2 text-xs text-white"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={w.freeShippingThreshold ?? ''}
                      placeholder="Aucun"
                      onChange={(e) =>
                        updateWilayaField(w.code, {
                          freeShippingThreshold: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="h-8 w-28 rounded-lg border border-white/10 bg-[#09090B] px-2 text-xs text-white placeholder:text-zinc-600"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={w.isActive}
                      onChange={(e) => updateWilayaField(w.code, { isActive: e.target.checked })}
                      className="h-4 w-4 accent-[#3B82F6]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
