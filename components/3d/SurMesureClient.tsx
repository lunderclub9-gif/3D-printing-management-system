'use client'

import { useMemo, useState } from 'react'
import { UploadCloud, Box, CheckCircle2, Phone, Layers, Sparkles, ArrowRight } from 'lucide-react'
import { FaWhatsapp } from 'react-icons/fa'
import ModelViewer3D, { type ModelMetrics } from './ModelViewer3D'
import type { PublicWilaya } from '@/lib/data/storefront'
import { formatCurrency } from '@/lib/utils/format'
import { normalizeAlgerianPhone } from '@/lib/validations/cod'
import { useSiteSettings } from '@/app/providers'

const FILAMENT_COLORS = [
  { name: 'Noir Mat', hex: '#18181B' },
  { name: 'Bleu Électrique', hex: '#3B82F6' },
  { name: 'Rouge Crimson', hex: '#EF4444' },
  { name: 'Blanc Pur', hex: '#F4F4F5' },
  { name: 'Gris Titane', hex: '#71717A' },
  { name: 'Or Silk', hex: '#EAB308' },
]

const MAX_BYTES = 25 * 1024 * 1024

export default function SurMesureClient({ wilayas }: { wilayas: PublicWilaya[] }) {
  const settings = useSiteSettings()
  const [file, setFile] = useState<File | null>(null)
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null)
  const [material, setMaterial] = useState<'PLA' | 'PETG'>('PLA')
  const [color, setColor] = useState(FILAMENT_COLORS[1])
  const [infillPercent, setInfillPercent] = useState(20)
  const [finish, setFinish] = useState('Standard (0.2mm)')
  const [dimensionsNotes, setDimensionsNotes] = useState('')

  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [wilayaCode, setWilayaCode] = useState<number>(
    wilayas.find((w) => w.code === 16)?.code ?? wilayas[0]?.code ?? 16
  )
  const [commune, setCommune] = useState('')

  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [quoteSuccess, setQuoteSuccess] = useState<{
    quoteCode: string
    estimatedPrice: number
  } | null>(null)

  const selectedWilaya = useMemo(
    () => wilayas.find((w) => w.code === wilayaCode) ?? wilayas[0],
    [wilayas, wilayaCode]
  )

  const estimatedPrice = useMemo(() => {
    const baseVolume = metrics ? metrics.volumeCm3 : file ? Math.max(8, file.size / 180000) : 0
    if (baseVolume <= 0) return 0
    const materialMult = material === 'PETG' ? 1.25 : 1
    const infillMult = 0.8 + infillPercent / 100
    const finishMult = finish.includes('0.12') ? 1.25 : 1
    const raw = Math.max(400, baseVolume * 45 * materialMult * infillMult * finishMult)
    return Math.round(raw / 50) * 50
  }, [metrics, file, material, infillPercent, finish])

  const handleFilePick = (picked: File | null) => {
    setError('')
    setMetrics(null)
    if (!picked) {
      setFile(null)
      return
    }
    const lower = picked.name.toLowerCase()
    if (!lower.endsWith('.stl') && !lower.endsWith('.obj') && !lower.endsWith('.3mf')) {
      setError('Format non supporté. Choisissez un fichier .STL, .OBJ ou .3MF.')
      return
    }
    if (picked.size > MAX_BYTES) {
      setError('Le fichier dépasse la limite maximale de 25 Mo.')
      return
    }
    setFile(picked)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!file) {
      setError('Veuillez d’abord importer votre fichier 3D (.STL, .OBJ ou .3MF).')
      return
    }
    const phone = normalizeAlgerianPhone(customerPhone)
    if (!/^0[567]\d{8}$/.test(phone)) {
      setError('Numéro algérien invalide (10 chiffres commençant par 05, 06 ou 07).')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const uploadRes = await fetch('/api/quotes/upload', {
        method: 'POST',
        body: formData,
      })
      const uploadJson = await uploadRes.json()
      if (!uploadRes.ok) {
        setError(uploadJson.error || 'Échec de l’envoi du fichier 3D.')
        return
      }

      const quoteRes = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone: phone,
          wilayaCode,
          commune: commune.trim() || null,
          fileName: uploadJson.data.fileName,
          fileUrl: uploadJson.data.fileUrl,
          fileFormat: uploadJson.data.fileFormat,
          fileSizeBytes: uploadJson.data.fileSizeBytes,
          material,
          color: color.name,
          infillPercent,
          finish,
          dimensionsNotes: dimensionsNotes.trim() || null,
          estimatedPrice: estimatedPrice || null,
        }),
      })

      const quoteJson = await quoteRes.json()
      if (!quoteRes.ok) {
        setError(quoteJson.error || 'Erreur lors de la création de la demande.')
        return
      }

      setQuoteSuccess({
        quoteCode: quoteJson.data.quoteCode,
        estimatedPrice,
      })
    } catch {
      setError('Erreur réseau. Veuillez réessayer.')
    } finally {
      setSubmitting(false)
    }
  }

  const cleanWa = (settings.whatsappNumber || '213791542762').replace(/[^\d]/g, '')

  if (quoteSuccess) {
    const waQuoteMsg = `Salam Lunder's 3D Studio, je viens d'envoyer le devis 3D ${quoteSuccess.quoteCode} (${file?.name}, ${material}, ${color.name}).`
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-3xl border border-emerald-500/30 bg-[#111114] p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="mt-4 text-2xl font-black text-white">Demande de devis envoyée !</h2>
          <p className="mt-2 text-sm text-zinc-400">
            Référence :{' '}
            <span className="rounded bg-blue-500/15 px-2.5 py-1 font-mono text-base font-bold text-[#3B82F6]">
              {quoteSuccess.quoteCode}
            </span>
          </p>
          {quoteSuccess.estimatedPrice > 0 && (
            <p className="mt-2 text-sm text-zinc-300">
              Estimation indicative :{' '}
              <strong className="text-white">{formatCurrency(quoteSuccess.estimatedPrice)}</strong>
            </p>
          )}
          <p className="mt-2 text-xs text-zinc-400">
            Notre équipe vérifie votre fichier 3D et vous confirme le tarif final sous peu.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(waQuoteMsg)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500"
            >
              <FaWhatsapp className="h-4 w-4" /> Discuter sur WhatsApp
            </a>
            <button
              type="button"
              onClick={() => {
                setQuoteSuccess(null)
                setFile(null)
                setMetrics(null)
              }}
              className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-300 hover:bg-white/5"
            >
              Envoyer un autre fichier
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        {/* LEFT: DROPZONE + 3D VIEWER */}
        <div className="space-y-5 lg:col-span-6">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-500/35 bg-[#111114] p-6 text-center transition hover:border-[#3B82F6] hover:bg-blue-500/5">
            <UploadCloud className="h-9 w-9 text-[#3B82F6]" />
            <span className="mt-2 text-sm font-bold text-white">
              {file ? file.name : 'Importer votre fichier 3D (.STL, .OBJ, .3MF)'}
            </span>
            <span className="mt-1 text-xs text-zinc-400">
              {file
                ? `${(file.size / (1024 * 1024)).toFixed(2)} Mo · Cliquez pour changer`
                : 'Taille max : 25 Mo · Validation automatique du maillage'}
            </span>
            <input
              type="file"
              accept=".stl,.obj,.3mf"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
            />
          </label>

          <ModelViewer3D file={file} colorHex={color.hex} onMetrics={setMetrics} />

          {metrics && (
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/[0.08] bg-[#111114] p-4 text-center">
              <div>
                <p className="text-[11px] text-zinc-400 uppercase">Dimensions (X × Y × Z)</p>
                <p className="mt-1 text-xs font-bold text-white sm:text-sm">
                  {metrics.xMm} × {metrics.yMm} × {metrics.zMm}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400 uppercase">Volume estimé</p>
                <p className="mt-1 text-xs font-bold text-white sm:text-sm">
                  ~{metrics.volumeCm3} cm³
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400 uppercase">Prix indicatif</p>
                <p className="mt-1 text-xs font-extrabold text-[#3B82F6] sm:text-sm">
                  {formatCurrency(estimatedPrice)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: OPTIONS & QUOTE FORM */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-white/[0.08] bg-[#111114] p-6 lg:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <div>
              <h2 className="text-lg font-extrabold text-white">Paramètres d&apos;impression</h2>
              <p className="text-xs text-zinc-400">Devis gratuit et réponse rapide</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-bold text-[#3B82F6]">
              <Layers className="h-3.5 w-3.5" /> PLA / PETG
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-300">
              {error}
            </div>
          )}

          {/* Material */}
          <div>
            <label className="mb-2 block text-xs font-bold tracking-wider text-zinc-300 uppercase">
              Matériau
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['PLA', 'PETG'] as const).map((mat) => (
                <button
                  key={mat}
                  type="button"
                  onClick={() => setMaterial(mat)}
                  className={`rounded-xl border p-3 text-left transition ${
                    material === mat
                      ? 'border-[#3B82F6] bg-blue-500/15'
                      : 'border-white/10 bg-[#09090B]'
                  }`}
                >
                  <p className="text-sm font-bold text-white">{mat}</p>
                  <p className="text-[11px] text-zinc-400">
                    {mat === 'PLA'
                      ? 'Déco, figurines, précision fine'
                      : 'Haute résistance mécanique & chaleur'}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Color swatches */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold tracking-wider text-zinc-300 uppercase">Couleur</span>
              <span className="font-semibold text-[#3B82F6]">{color.name}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {FILAMENT_COLORS.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    color.name === c.name
                      ? 'border-[#3B82F6] bg-blue-500/15 text-white'
                      : 'border-white/10 bg-[#09090B] text-zinc-300'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/25"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {/* Infill & Finish */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Remplissage (Infill)
              </label>
              <select
                value={infillPercent}
                onChange={(e) => setInfillPercent(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value={15}>15% (Décoratif léger)</option>
                <option value={20}>20% (Standard polyvalent)</option>
                <option value={40}>40% (Renforcé)</option>
                <option value={100}>100% (Plein / Pièce mécanique)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Finition</label>
              <select
                value={finish}
                onChange={(e) => setFinish(e.target.value)}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="Standard (0.2mm)">Standard (0.20mm)</option>
                <option value="Haute Précision (0.12mm)">Haute Précision (0.12mm)</option>
                <option value="Robuste (0.24mm / parois épaisses)">
                  Robuste (0.24mm · parois épaisses)
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-300">
              Dimensions souhaitées / Remarques
            </label>
            <textarea
              rows={2}
              value={dimensionsNotes}
              onChange={(e) => setDimensionsNotes(e.target.value)}
              placeholder="Ex: Hauteur souhaitée 15 cm, ou échelle 100%, quantité 2 pièces..."
              className="w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          {/* Contact */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Nom complet *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Votre nom"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Téléphone (05/06/07) *
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0550 12 34 56"
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] pr-3.5 pl-9 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Wilaya</label>
              <select
                value={wilayaCode}
                onChange={(e) => setWilayaCode(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              >
                {wilayas.map((w) => (
                  <option key={w.code} value={w.code}>
                    {String(w.code).padStart(2, '0')} - {w.nameFr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">Commune</label>
              <input
                type="text"
                list={`quote-communes-${wilayaCode}`}
                value={commune}
                onChange={(e) => setCommune(e.target.value)}
                placeholder="Optionnel"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#09090B] px-3.5 text-sm text-white focus:border-[#3B82F6] focus:outline-none"
              />
              <datalist id={`quote-communes-${wilayaCode}`}>
                {(selectedWilaya?.communes ?? []).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          {estimatedPrice > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-blue-500/25 bg-blue-500/10 px-4 py-3 text-sm">
              <span className="inline-flex items-center gap-1.5 text-blue-200">
                <Sparkles className="h-4 w-4 text-[#3B82F6]" /> Estimation indicative
              </span>
              <span className="text-base font-black text-white">
                ~{formatCurrency(estimatedPrice)}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B82F6] py-3.5 text-sm font-extrabold text-white shadow-lg shadow-blue-500/25 transition hover:bg-blue-500 disabled:opacity-50"
          >
            <Box className="h-4 w-4" />
            {submitting ? 'Envoi en cours...' : 'Envoyer la demande de devis'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  )
}
