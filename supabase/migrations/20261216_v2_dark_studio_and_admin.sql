-- ============================================================================
-- LUNDER'S 3D STUDIO — V2 Dark Studio & Admin (Isolated Schema: studio_v2)
-- 100% SAFE FOR LIVE DATABASES:
--   * Creates and uses dedicated schema "studio_v2"
--   * NEVER modifies, alters, or deletes any existing table in "public"
--   * Enables strict Row Level Security (RLS) on every studio_v2 table
--   * Set DATABASE_URL="postgresql://...?schema=studio_v2" in production
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS "studio_v2";

-- 1. Enums inside studio_v2 --------------------------------------------------

DO $$ BEGIN
  CREATE TYPE "studio_v2"."Role" AS ENUM ('ADMIN', 'STAFF', 'CUSTOMER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "studio_v2"."OrderStatus" AS ENUM (
    'PENDING', 'CONFIRMED', 'IN_PRINT_QUEUE', 'PRINTING', 'PRINTED',
    'QUALITY_CHECK', 'PACKAGING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "studio_v2"."QuotationStatus" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "studio_v2"."PrintJobStatus" AS ENUM ('QUEUED', 'PRINTING', 'PAUSED', 'COMPLETED', 'FAILED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "studio_v2"."StockMovementType" AS ENUM ('IN', 'OUT', 'ADJUSTMENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "studio_v2"."PurchaseStatus" AS ENUM ('ORDERED', 'RECEIVED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Base & Atelier Tables inside studio_v2 ----------------------------------

CREATE TABLE IF NOT EXISTS "studio_v2"."users" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT NOT NULL UNIQUE,
  "name" TEXT,
  "avatarUrl" TEXT,
  "role" "studio_v2"."Role" NOT NULL DEFAULT 'CUSTOMER',
  "phone" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."addresses" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "studio_v2"."users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "label" TEXT NOT NULL DEFAULT 'Home',
  "firstName" TEXT NOT NULL,
  "lastName" TEXT NOT NULL,
  "street" TEXT NOT NULL,
  "city" TEXT NOT NULL,
  "province" TEXT NOT NULL,
  "postalCode" TEXT NOT NULL,
  "country" TEXT NOT NULL DEFAULT 'Algérie',
  "isDefault" BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS "addresses_userId_idx" ON "studio_v2"."addresses" ("userId");

CREATE TABLE IF NOT EXISTS "studio_v2"."categories" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "slug" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "imageUrl" TEXT,
  "parentId" TEXT REFERENCES "studio_v2"."categories" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."products" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "categoryId" TEXT NOT NULL REFERENCES "studio_v2"."categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "basePrice" DECIMAL(12, 2) NOT NULL,
  "salePrice" DECIMAL(12, 2),
  "sku" TEXT NOT NULL UNIQUE,
  "stockQuantity" INTEGER NOT NULL DEFAULT 0,
  "stockStatus" TEXT NOT NULL DEFAULT 'IN_STOCK',
  "badge" TEXT,
  "videoUrl" TEXT,
  "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
  "isBestSeller" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "weight" DOUBLE PRECISION,
  "dimensions" TEXT,
  "tags" TEXT DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "products_categoryId_idx" ON "studio_v2"."products" ("categoryId");

CREATE TABLE IF NOT EXISTS "studio_v2"."product_images" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "url" TEXT NOT NULL,
  "altText" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS "studio_v2"."cost_configs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL UNIQUE REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "filamentGrams" DOUBLE PRECISION NOT NULL,
  "filamentCostPerG" DECIMAL(12, 4) NOT NULL,
  "printHours" DOUBLE PRECISION NOT NULL,
  "electricityKwh" DOUBLE PRECISION NOT NULL,
  "electricityCost" DECIMAL(12, 2) NOT NULL,
  "laborHours" DOUBLE PRECISION NOT NULL,
  "laborRatePerHour" DECIMAL(12, 2) NOT NULL,
  "packagingCost" DECIMAL(12, 2) NOT NULL,
  "shippingCost" DECIMAL(12, 2) NOT NULL,
  "profitMargin" DOUBLE PRECISION NOT NULL DEFAULT 0.3
);

CREATE TABLE IF NOT EXISTS "studio_v2"."cart_items" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "studio_v2"."users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "productId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "cart_items_userId_productId_key" ON "studio_v2"."cart_items" ("userId", "productId");

CREATE TABLE IF NOT EXISTS "studio_v2"."wishlist_items" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "studio_v2"."users" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "productId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "wishlist_items_userId_productId_key" ON "studio_v2"."wishlist_items" ("userId", "productId");

CREATE TABLE IF NOT EXISTS "studio_v2"."orders" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderNumber" TEXT NOT NULL UNIQUE,
  "userId" TEXT REFERENCES "studio_v2"."users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "addressId" TEXT REFERENCES "studio_v2"."addresses" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "customerName" TEXT,
  "customerPhone" TEXT,
  "wilayaCode" INTEGER,
  "wilayaName" TEXT,
  "commune" TEXT,
  "addressLine" TEXT,
  "deliveryType" TEXT NOT NULL DEFAULT 'HOME',
  "promoCode" TEXT,
  "source" TEXT NOT NULL DEFAULT 'STOREFRONT',
  "internalNote" TEXT,
  "status" "studio_v2"."OrderStatus" NOT NULL DEFAULT 'PENDING',
  "subtotal" DECIMAL(12, 2) NOT NULL,
  "shippingFee" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "electricityFee" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "discount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "total" DECIMAL(12, 2) NOT NULL,
  "notes" TEXT,
  "trackingNumber" TEXT,
  "printedPhotoUrl" TEXT,
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "orders_userId_idx" ON "studio_v2"."orders" ("userId");
CREATE INDEX IF NOT EXISTS "orders_customerPhone_idx" ON "studio_v2"."orders" ("customerPhone");
CREATE INDEX IF NOT EXISTS "orders_status_idx" ON "studio_v2"."orders" ("status");
CREATE INDEX IF NOT EXISTS "orders_createdAt_idx" ON "studio_v2"."orders" ("createdAt");

CREATE TABLE IF NOT EXISTS "studio_v2"."order_items" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "studio_v2"."orders" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "productId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "quantity" INTEGER NOT NULL,
  "unitPrice" DECIMAL(12, 2) NOT NULL,
  "totalPrice" DECIMAL(12, 2) NOT NULL,
  "selectedVariants" TEXT,
  "packLabel" TEXT,
  "productNameSnapshot" TEXT
);
CREATE INDEX IF NOT EXISTS "order_items_orderId_idx" ON "studio_v2"."order_items" ("orderId");
CREATE INDEX IF NOT EXISTS "order_items_productId_idx" ON "studio_v2"."order_items" ("productId");

CREATE TABLE IF NOT EXISTS "studio_v2"."order_status_logs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "studio_v2"."orders" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "status" "studio_v2"."OrderStatus" NOT NULL,
  "notes" TEXT,
  "changedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "order_status_logs_orderId_idx" ON "studio_v2"."order_status_logs" ("orderId");

CREATE TABLE IF NOT EXISTS "studio_v2"."quotations" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL UNIQUE REFERENCES "studio_v2"."orders" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "quoteNumber" TEXT NOT NULL UNIQUE,
  "status" "studio_v2"."QuotationStatus" NOT NULL DEFAULT 'DRAFT',
  "validUntil" TIMESTAMP(3) NOT NULL,
  "pdfUrl" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."invoices" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL UNIQUE REFERENCES "studio_v2"."orders" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "invoiceNumber" TEXT NOT NULL UNIQUE,
  "pdfUrl" TEXT,
  "paidAt" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."printers" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "brand" TEXT NOT NULL DEFAULT 'Bambu Lab',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "ipAddress" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."print_jobs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "orderId" TEXT NOT NULL REFERENCES "studio_v2"."orders" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "printerId" TEXT REFERENCES "studio_v2"."printers" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "status" "studio_v2"."PrintJobStatus" NOT NULL DEFAULT 'QUEUED',
  "filamentUsedGrams" DOUBLE PRECISION,
  "printTimeMinutes" INTEGER,
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "print_jobs_orderId_idx" ON "studio_v2"."print_jobs" ("orderId");
CREATE INDEX IF NOT EXISTS "print_jobs_printerId_idx" ON "studio_v2"."print_jobs" ("printerId");
CREATE INDEX IF NOT EXISTS "print_jobs_status_idx" ON "studio_v2"."print_jobs" ("status");

CREATE TABLE IF NOT EXISTS "studio_v2"."maintenance_logs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "printerId" TEXT NOT NULL REFERENCES "studio_v2"."printers" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "description" TEXT NOT NULL,
  "performedBy" TEXT,
  "performedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "maintenance_logs_printerId_idx" ON "studio_v2"."maintenance_logs" ("printerId");

CREATE TABLE IF NOT EXISTS "studio_v2"."suppliers" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "contact" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "address" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."purchases" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "itemName" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "supplierId" TEXT REFERENCES "studio_v2"."suppliers" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "quantity" DOUBLE PRECISION NOT NULL,
  "unit" TEXT NOT NULL DEFAULT 'pcs',
  "unitCost" DECIMAL(12, 2) NOT NULL,
  "totalCost" DECIMAL(12, 2) NOT NULL,
  "status" "studio_v2"."PurchaseStatus" NOT NULL DEFAULT 'ORDERED',
  "orderedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "receivedAt" TIMESTAMP(3),
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "purchases_supplierId_idx" ON "studio_v2"."purchases" ("supplierId");
CREATE INDEX IF NOT EXISTS "purchases_status_idx" ON "studio_v2"."purchases" ("status");

CREATE TABLE IF NOT EXISTS "studio_v2"."filament_materials" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "properties" TEXT
);

CREATE TABLE IF NOT EXISTS "studio_v2"."filaments" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "materialId" TEXT NOT NULL REFERENCES "studio_v2"."filament_materials" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "supplierId" TEXT REFERENCES "studio_v2"."suppliers" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "color" TEXT NOT NULL,
  "colorHex" TEXT,
  "weightGrams" DOUBLE PRECISION NOT NULL,
  "pricePerKg" DECIMAL(12, 2) NOT NULL,
  "stockGrams" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "lowStockAlertG" DOUBLE PRECISION NOT NULL DEFAULT 200,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."stock_movements" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "filamentId" TEXT NOT NULL REFERENCES "studio_v2"."filaments" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "type" "studio_v2"."StockMovementType" NOT NULL,
  "grams" DOUBLE PRECISION NOT NULL,
  "notes" TEXT,
  "reference" TEXT,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "stock_movements_filamentId_idx" ON "studio_v2"."stock_movements" ("filamentId");
CREATE INDEX IF NOT EXISTS "stock_movements_createdAt_idx" ON "studio_v2"."stock_movements" ("createdAt");

CREATE TABLE IF NOT EXISTS "studio_v2"."production_bases" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."production_types" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "baseId" TEXT NOT NULL REFERENCES "studio_v2"."production_bases" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "name" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "production_types_baseId_name_key" ON "studio_v2"."production_types" ("baseId", "name");

CREATE TABLE IF NOT EXISTS "studio_v2"."production_colors" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL UNIQUE,
  "colorHex" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."production_logs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "product" TEXT NOT NULL,
  "type" TEXT,
  "item" TEXT,
  "filamentId" TEXT REFERENCES "studio_v2"."filaments" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "quantity" INTEGER NOT NULL,
  "amount" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "producedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "producedBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "production_logs_filamentId_idx" ON "studio_v2"."production_logs" ("filamentId");
CREATE INDEX IF NOT EXISTS "production_logs_producedAt_idx" ON "studio_v2"."production_logs" ("producedAt");

CREATE TABLE IF NOT EXISTS "studio_v2"."production_checkouts" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "product" TEXT NOT NULL,
  "type" TEXT,
  "item" TEXT,
  "filamentId" TEXT REFERENCES "studio_v2"."filaments" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "productionLogId" TEXT REFERENCES "studio_v2"."production_logs" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "quantity" INTEGER NOT NULL,
  "unitPrice" DECIMAL(12, 2) NOT NULL,
  "totalAmount" DECIMAL(12, 2) NOT NULL,
  "checkedOutAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checkedOutBy" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "production_checkouts_filamentId_idx" ON "studio_v2"."production_checkouts" ("filamentId");
CREATE INDEX IF NOT EXISTS "production_checkouts_productionLogId_idx" ON "studio_v2"."production_checkouts" ("productionLogId");
CREATE INDEX IF NOT EXISTS "production_checkouts_checkedOutAt_idx" ON "studio_v2"."production_checkouts" ("checkedOutAt");

CREATE TABLE IF NOT EXISTS "studio_v2"."reviews" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" TEXT REFERENCES "studio_v2"."users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "authorName" TEXT,
  "wilayaName" TEXT,
  "photoUrl" TEXT,
  "rating" INTEGER NOT NULL,
  "title" TEXT,
  "body" TEXT,
  "isApproved" BOOLEAN NOT NULL DEFAULT false,
  "isFeaturedHome" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS "reviews_productId_userId_key" ON "studio_v2"."reviews" ("productId", "userId");

CREATE TABLE IF NOT EXISTS "studio_v2"."review_replies" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "reviewId" TEXT NOT NULL REFERENCES "studio_v2"."reviews" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "authorId" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. V2 E-commerce & CMS Tables inside studio_v2 -----------------------------

CREATE TABLE IF NOT EXISTS "studio_v2"."product_variant_groups" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'SELECT',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isRequired" BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS "product_variant_groups_productId_idx" ON "studio_v2"."product_variant_groups" ("productId");

CREATE TABLE IF NOT EXISTS "studio_v2"."product_variant_options" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "groupId" TEXT NOT NULL REFERENCES "studio_v2"."product_variant_groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "label" TEXT NOT NULL,
  "colorHex" TEXT,
  "imageUrl" TEXT,
  "priceDelta" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "stockStatus" TEXT NOT NULL DEFAULT 'IN_STOCK',
  "sortOrder" INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS "product_variant_options_groupId_idx" ON "studio_v2"."product_variant_options" ("groupId");

CREATE TABLE IF NOT EXISTS "studio_v2"."product_packs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "label" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "packPrice" DECIMAL(12, 2) NOT NULL,
  "badge" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX IF NOT EXISTS "product_packs_productId_idx" ON "studio_v2"."product_packs" ("productId");

CREATE TABLE IF NOT EXISTS "studio_v2"."product_cross_sells" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "relatedProductId" TEXT NOT NULL REFERENCES "studio_v2"."products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "sortOrder" INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX IF NOT EXISTS "product_cross_sells_productId_relatedProductId_key"
  ON "studio_v2"."product_cross_sells" ("productId", "relatedProductId");

CREATE TABLE IF NOT EXISTS "studio_v2"."wilaya_tariffs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "code" INTEGER NOT NULL UNIQUE,
  "nameFr" TEXT NOT NULL,
  "nameAr" TEXT,
  "stopDeskFee" DECIMAL(12, 2) NOT NULL,
  "homeDeliveryFee" DECIMAL(12, 2) NOT NULL,
  "freeShippingThreshold" DECIMAL(12, 2),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."promo_codes" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "code" TEXT NOT NULL UNIQUE,
  "discountType" TEXT NOT NULL DEFAULT 'PERCENT',
  "discountValue" DECIMAL(12, 2) NOT NULL,
  "minOrderAmount" DECIMAL(12, 2),
  "maxUses" INTEGER,
  "usedCount" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."custom_quotes" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "quoteCode" TEXT NOT NULL UNIQUE,
  "customerName" TEXT NOT NULL,
  "customerPhone" TEXT NOT NULL,
  "wilayaCode" INTEGER,
  "wilayaName" TEXT,
  "commune" TEXT,
  "fileName" TEXT NOT NULL,
  "fileUrl" TEXT NOT NULL,
  "fileFormat" TEXT NOT NULL,
  "fileSizeBytes" INTEGER NOT NULL,
  "material" TEXT NOT NULL DEFAULT 'PLA',
  "color" TEXT,
  "infillPercent" INTEGER NOT NULL DEFAULT 20,
  "finish" TEXT,
  "dimensionsNotes" TEXT,
  "estimatedPrice" DECIMAL(12, 2),
  "quotedPrice" DECIMAL(12, 2),
  "status" TEXT NOT NULL DEFAULT 'NEW',
  "adminNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "custom_quotes_status_idx" ON "studio_v2"."custom_quotes" ("status");
CREATE INDEX IF NOT EXISTS "custom_quotes_createdAt_idx" ON "studio_v2"."custom_quotes" ("createdAt");

CREATE TABLE IF NOT EXISTS "studio_v2"."faqs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "question" TEXT NOT NULL,
  "answer" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "studio_v2"."site_settings" (
  "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
  "announcementText" TEXT NOT NULL DEFAULT 'Livraison 58 Wilayas · Paiement à la livraison (COD)',
  "announcementEnabled" BOOLEAN NOT NULL DEFAULT true,
  "heroBadge" TEXT NOT NULL DEFAULT 'IMPRESSION 3D HAUTE PRÉCISION · ALGÉRIE',
  "heroTitle" TEXT NOT NULL DEFAULT 'LUNDER''S 3D STUDIO',
  "heroSubtitle" TEXT NOT NULL DEFAULT 'Décoration gaming, accessoires sur mesure et pièces 3D haute qualité imprimées en Algérie. Paiement à la livraison dans les 58 wilayas.',
  "heroCtaLabel" TEXT NOT NULL DEFAULT 'Découvrir la boutique',
  "heroCtaHref" TEXT NOT NULL DEFAULT '/products',
  "heroImageUrl" TEXT,
  "heroFeaturedProductId" TEXT,
  "compareTitle" TEXT NOT NULL DEFAULT 'De votre idée brute à la pièce finie',
  "compareSubtitle" TEXT NOT NULL DEFAULT 'Comparatif réel entre modèle 3D brut et impression finale PLA/PETG haute résolution.',
  "beforeImageUrl" TEXT,
  "beforeLabel" TEXT NOT NULL DEFAULT 'Modèle 3D / Prototype brut',
  "afterImageUrl" TEXT,
  "afterLabel" TEXT NOT NULL DEFAULT 'Impression finale Lunder''s',
  "whatsappNumber" TEXT NOT NULL DEFAULT '213791542762',
  "instagramUrl" TEXT NOT NULL DEFAULT 'https://instagram.com/lunders3dstudio',
  "tiktokUrl" TEXT NOT NULL DEFAULT 'https://tiktok.com/@lunders3dstudio',
  "metaPixelId" TEXT,
  "tiktokPixelId" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Grants & Helper Admin Function ------------------------------------------

GRANT USAGE ON SCHEMA "studio_v2" TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA "studio_v2" TO postgres, service_role;
GRANT SELECT ON
  "studio_v2"."categories", "studio_v2"."products", "studio_v2"."product_images",
  "studio_v2"."product_variant_groups", "studio_v2"."product_variant_options",
  "studio_v2"."product_packs", "studio_v2"."product_cross_sells",
  "studio_v2"."wilaya_tariffs", "studio_v2"."reviews", "studio_v2"."faqs",
  "studio_v2"."site_settings"
TO anon, authenticated;
GRANT INSERT ON
  "studio_v2"."orders", "studio_v2"."order_items",
  "studio_v2"."order_status_logs", "studio_v2"."custom_quotes"
TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA "studio_v2" TO authenticated;

CREATE OR REPLACE FUNCTION "studio_v2"."is_lunder_admin"()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "studio_v2"."users" u
    WHERE u.id = auth.uid()::text
      AND u.role IN ('ADMIN', 'STAFF')
  );
$$;

-- 5. Strict Row Level Security (RLS) on all studio_v2 tables -----------------

DO $$
DECLARE
  tbl TEXT;
  all_tables TEXT[] := ARRAY[
    'users', 'addresses', 'categories', 'products', 'product_images', 'cost_configs',
    'cart_items', 'wishlist_items', 'orders', 'order_items', 'order_status_logs',
    'quotations', 'invoices', 'printers', 'print_jobs', 'maintenance_logs',
    'suppliers', 'purchases', 'filament_materials', 'filaments', 'stock_movements',
    'production_bases', 'production_types', 'production_colors',
    'production_logs', 'production_checkouts', 'reviews', 'review_replies',
    'product_variant_groups', 'product_variant_options', 'product_packs',
    'product_cross_sells', 'wilaya_tariffs', 'promo_codes', 'custom_quotes',
    'faqs', 'site_settings'
  ];
BEGIN
  FOREACH tbl IN ARRAY all_tables LOOP
    EXECUTE format('ALTER TABLE "studio_v2".%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Admin full access %I" ON "studio_v2".%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Admin full access %I" ON "studio_v2".%I FOR ALL USING ("studio_v2".is_lunder_admin()) WITH CHECK ("studio_v2".is_lunder_admin());',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Public READ policies
DROP POLICY IF EXISTS "Public read active categories" ON "studio_v2"."categories";
CREATE POLICY "Public read active categories" ON "studio_v2"."categories"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read active products" ON "studio_v2"."products";
CREATE POLICY "Public read active products" ON "studio_v2"."products"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read active product images" ON "studio_v2"."product_images";
CREATE POLICY "Public read active product images" ON "studio_v2"."product_images"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "studio_v2"."products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read variant groups" ON "studio_v2"."product_variant_groups";
CREATE POLICY "Public read variant groups" ON "studio_v2"."product_variant_groups"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "studio_v2"."products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read variant options" ON "studio_v2"."product_variant_options";
CREATE POLICY "Public read variant options" ON "studio_v2"."product_variant_options"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM "studio_v2"."product_variant_groups" g
      JOIN "studio_v2"."products" p ON p."id" = g."productId"
      WHERE g."id" = "groupId" AND p."isActive" = true
    )
  );

DROP POLICY IF EXISTS "Public read active packs" ON "studio_v2"."product_packs";
CREATE POLICY "Public read active packs" ON "studio_v2"."product_packs"
  FOR SELECT USING (
    "isActive" = true
    AND EXISTS (SELECT 1 FROM "studio_v2"."products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read cross sells" ON "studio_v2"."product_cross_sells";
CREATE POLICY "Public read cross sells" ON "studio_v2"."product_cross_sells"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "studio_v2"."products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read active wilaya tariffs" ON "studio_v2"."wilaya_tariffs";
CREATE POLICY "Public read active wilaya tariffs" ON "studio_v2"."wilaya_tariffs"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read approved reviews" ON "studio_v2"."reviews";
CREATE POLICY "Public read approved reviews" ON "studio_v2"."reviews"
  FOR SELECT USING ("isApproved" = true);

DROP POLICY IF EXISTS "Public read active faqs" ON "studio_v2"."faqs";
CREATE POLICY "Public read active faqs" ON "studio_v2"."faqs"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read site settings" ON "studio_v2"."site_settings";
CREATE POLICY "Public read site settings" ON "studio_v2"."site_settings"
  FOR SELECT USING (true);

-- Public INSERT-ONLY policies
DROP POLICY IF EXISTS "Public insert COD orders" ON "studio_v2"."orders";
CREATE POLICY "Public insert COD orders" ON "studio_v2"."orders"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert COD order items" ON "studio_v2"."order_items";
CREATE POLICY "Public insert COD order items" ON "studio_v2"."order_items"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert initial status log" ON "studio_v2"."order_status_logs";
CREATE POLICY "Public insert initial status log" ON "studio_v2"."order_status_logs"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert custom quotes" ON "studio_v2"."custom_quotes";
CREATE POLICY "Public insert custom quotes" ON "studio_v2"."custom_quotes"
  FOR INSERT WITH CHECK (true);

-- 6. Storage buckets & policies (product-media & custom-3d-models) -----------

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-media', 'product-media', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('custom-3d-models', 'custom-3d-models', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product-media" ON storage.objects;
CREATE POLICY "Public read product-media" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-media');

DROP POLICY IF EXISTS "Admin manage product-media" ON storage.objects;
CREATE POLICY "Admin manage product-media" ON storage.objects
  FOR ALL USING (bucket_id = 'product-media' AND "studio_v2".is_lunder_admin())
  WITH CHECK (bucket_id = 'product-media' AND "studio_v2".is_lunder_admin());

DROP POLICY IF EXISTS "Public upload custom-3d-models" ON storage.objects;
CREATE POLICY "Public upload custom-3d-models" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'custom-3d-models');

DROP POLICY IF EXISTS "Admin read manage custom-3d-models" ON storage.objects;
CREATE POLICY "Admin read manage custom-3d-models" ON storage.objects
  FOR ALL USING (bucket_id = 'custom-3d-models' AND "studio_v2".is_lunder_admin())
  WITH CHECK (bucket_id = 'custom-3d-models' AND "studio_v2".is_lunder_admin());

-- 7. Default SiteSettings row (idempotent) -----------------------------------

INSERT INTO "studio_v2"."site_settings" ("id")
VALUES ('default')
ON CONFLICT ("id") DO NOTHING;
