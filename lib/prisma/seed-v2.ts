import type { PrismaClient } from '@/app/generated/prisma'
import { ALGERIA_WILAYAS } from '@/lib/data/algeria-wilayas'

const STARTER_FAQS = [
  {
    question: 'Comment fonctionne le paiement à la livraison (COD) ?',
    answer:
      'Vous commandez en 1 minute sans carte bancaire. Notre équipe vous appelle pour confirmer la commande, puis vous payez en espèces directement au livreur ou au bureau Stop Desk à la réception du colis.',
    sortOrder: 1,
  },
  {
    question: 'Quels sont les délais de fabrication et de livraison dans les 58 wilayas ?',
    answer:
      'Les produits en stock sont expédiés sous 24 à 48h. Les commandes sur mesure demandent généralement 2 à 4 jours d’impression selon la taille. La livraison prend 1 à 3 jours au Nord et 3 à 5 jours vers le Sud.',
    sortOrder: 2,
  },
  {
    question: 'Quelle est la différence entre le PLA et le PETG ?',
    answer:
      'Le PLA est idéal pour la décoration, le gaming, les figurines et les accessoires intérieurs grâce à son rendu net et ses couleurs vibrantes. Le PETG est recommandé pour les pièces mécaniques, supports exposés à la chaleur ou à l’humidité.',
    sortOrder: 3,
  },
  {
    question: 'Puis-je commander un fichier 3D personnalisé (.STL, .OBJ, .3MF) ?',
    answer:
      'Oui ! Rendez-vous sur la page Sur Mesure 3D, importez votre modèle pour le visualiser en 3D, choisissez le matériau et le remplissage, puis envoyez votre demande de devis gratuite.',
    sortOrder: 4,
  },
]

const STARTER_REVIEWS = [
  {
    authorName: 'Amine B.',
    wilayaName: 'Alger',
    rating: 5,
    title: 'Finition ultra propre',
    body: 'Cadre CS2 et support casque reçus en 24h en Stop Desk. Aucune bavure d’impression, rendu premium sur mon setup.',
    isApproved: true,
    isFeaturedHome: true,
  },
  {
    authorName: 'Yacine M.',
    wilayaName: 'Oran',
    rating: 5,
    title: 'Impression sur mesure exacte',
    body: 'J’ai envoyé mon fichier STL de pièce mécanique en PETG, les cotes sont respectées au millimètre. Service réactif sur WhatsApp.',
    isApproved: true,
    isFeaturedHome: true,
  },
  {
    authorName: 'Sarra K.',
    wilayaName: 'Constantine',
    rating: 5,
    title: 'Pack porte-clés personnalisé',
    body: 'Commande de 20 porte-clés personnalisés pour un événement, tarif dégressif top et livraison rapide.',
    isApproved: true,
    isFeaturedHome: true,
  },
]

export async function seedV2Data(prisma: PrismaClient) {
  // 1. Ensure all 58 Algerian Wilayas exist without overwriting custom admin edits
  const existingCodes = await prisma.wilayaTariff.findMany({ select: { code: true } })
  const codeSet = new Set(existingCodes.map((w) => w.code))
  const missingWilayas = ALGERIA_WILAYAS.filter((w) => !codeSet.has(w.code))
  if (missingWilayas.length > 0) {
    await prisma.wilayaTariff.createMany({
      data: missingWilayas.map((w) => ({
        code: w.code,
        nameFr: w.nameFr,
        nameAr: w.nameAr,
        stopDeskFee: w.stopDeskFee,
        homeDeliveryFee: w.homeDeliveryFee,
        isActive: true,
      })),
    })
  }

  // 2. Ensure SiteSettings singleton row exists
  await prisma.siteSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      announcementText:
        'Livraison 58 Wilayas · Paiement à la livraison (COD) · Impression Haute Précision',
      announcementEnabled: true,
      heroBadge: "LUNDER'S 3D STUDIO · ALGÉRIE",
      heroTitle: "LUNDER'S 3D STUDIO",
      heroSubtitle:
        'Décoration gaming, accessoires tech et pièces sur mesure imprimées en 3D haute précision. Commandez en 30 secondes et payez à la livraison partout en Algérie.',
      heroCtaLabel: 'Découvrir la boutique',
      heroCtaHref: '/products',
      compareTitle: 'De votre fichier 3D brut à la pièce finie',
      compareSubtitle:
        'Glissez le curseur pour comparer le prototype brut et la pièce finale imprimée et finie dans notre atelier.',
      beforeLabel: 'Modèle brut / Prototype',
      afterLabel: "Finition Studio Lunder's",
      whatsappNumber: '213791542762',
      instagramUrl: 'https://instagram.com/lunders3dstudio',
      tiktokUrl: 'https://tiktok.com/@lunders3dstudio',
    },
  })

  // 3. Starter FAQs only if none exist
  const faqCount = await prisma.faq.count()
  if (faqCount === 0) {
    await prisma.faq.createMany({ data: STARTER_FAQS })
  }

  // 4. Starter promo code only if none exist
  const promoCount = await prisma.promoCode.count()
  if (promoCount === 0) {
    await prisma.promoCode.create({
      data: {
        code: 'LUNDER10',
        discountType: 'PERCENT',
        discountValue: 10,
        isActive: true,
      },
    })
  }

  // 5. Starter featured reviews only if none exist
  const featuredReviews = await prisma.review.count({ where: { isFeaturedHome: true } })
  if (featuredReviews === 0) {
    await prisma.review.createMany({ data: STARTER_REVIEWS })
  }
}

let bootPromise: Promise<void> | null = null

export function ensureV2Seeded(prisma: PrismaClient): Promise<void> {
  if (!bootPromise) {
    bootPromise = seedV2Data(prisma).catch((err) => {
      bootPromise = null
      console.error('[ensureV2Seeded]', err)
    })
  }
  return bootPromise
}
