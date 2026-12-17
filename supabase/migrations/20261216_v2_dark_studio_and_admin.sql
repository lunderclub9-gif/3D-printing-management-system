-- ============================================================================
-- LUNDER'S 3D STUDIO — V2 Dark Studio & Admin (Additive SQL + Strict RLS)
-- Safe to run on an existing Supabase/PostgreSQL database:
--   * No DROP TABLE / TRUNCATE / DELETE statements
--   * Uses IF NOT EXISTS and additive ALTER TABLE ... ADD COLUMN IF NOT EXISTS
--   * Preserves all existing products, categories, orders, users, inventory
-- ============================================================================

-- 1. Additive columns on existing tables -------------------------------------

ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "badge" TEXT,
  ADD COLUMN IF NOT EXISTS "stockStatus" TEXT NOT NULL DEFAULT 'IN_STOCK',
  ADD COLUMN IF NOT EXISTS "videoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "isBestSeller" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "orders"
  ALTER COLUMN "userId" DROP NOT NULL;

ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "customerName" TEXT,
  ADD COLUMN IF NOT EXISTS "customerPhone" TEXT,
  ADD COLUMN IF NOT EXISTS "wilayaCode" INTEGER,
  ADD COLUMN IF NOT EXISTS "wilayaName" TEXT,
  ADD COLUMN IF NOT EXISTS "commune" TEXT,
  ADD COLUMN IF NOT EXISTS "addressLine" TEXT,
  ADD COLUMN IF NOT EXISTS "deliveryType" TEXT NOT NULL DEFAULT 'HOME',
  ADD COLUMN IF NOT EXISTS "promoCode" TEXT,
  ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'STOREFRONT',
  ADD COLUMN IF NOT EXISTS "internalNote" TEXT;

ALTER TABLE "order_items"
  ADD COLUMN IF NOT EXISTS "selectedVariants" TEXT,
  ADD COLUMN IF NOT EXISTS "packLabel" TEXT,
  ADD COLUMN IF NOT EXISTS "productNameSnapshot" TEXT;

ALTER TABLE "reviews"
  ALTER COLUMN "productId" DROP NOT NULL,
  ALTER COLUMN "userId" DROP NOT NULL;

ALTER TABLE "reviews"
  ADD COLUMN IF NOT EXISTS "authorName" TEXT,
  ADD COLUMN IF NOT EXISTS "wilayaName" TEXT,
  ADD COLUMN IF NOT EXISTS "photoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "isFeaturedHome" BOOLEAN NOT NULL DEFAULT false;

-- 2. New tables --------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "product_variant_groups" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'SELECT',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isRequired" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "product_variant_groups_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "product_variant_groups_productId_idx"
  ON "product_variant_groups" ("productId");

CREATE TABLE IF NOT EXISTS "product_variant_options" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "groupId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "colorHex" TEXT,
  "imageUrl" TEXT,
  "priceDelta" DECIMAL(12, 2) NOT NULL DEFAULT 0,
  "stockStatus" TEXT NOT NULL DEFAULT 'IN_STOCK',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "product_variant_options_groupId_fkey"
    FOREIGN KEY ("groupId") REFERENCES "product_variant_groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "product_variant_options_groupId_idx"
  ON "product_variant_options" ("groupId");

CREATE TABLE IF NOT EXISTS "product_packs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "packPrice" DECIMAL(12, 2) NOT NULL,
  "badge" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "product_packs_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "product_packs_productId_idx"
  ON "product_packs" ("productId");

CREATE TABLE IF NOT EXISTS "product_cross_sells" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "productId" TEXT NOT NULL,
  "relatedProductId" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "product_cross_sells_productId_fkey"
    FOREIGN KEY ("productId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "product_cross_sells_relatedProductId_fkey"
    FOREIGN KEY ("relatedProductId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "product_cross_sells_productId_relatedProductId_key"
  ON "product_cross_sells" ("productId", "relatedProductId");

CREATE TABLE IF NOT EXISTS "wilaya_tariffs" (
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

CREATE TABLE IF NOT EXISTS "promo_codes" (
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

CREATE TABLE IF NOT EXISTS "custom_quotes" (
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

CREATE INDEX IF NOT EXISTS "custom_quotes_status_idx" ON "custom_quotes" ("status");
CREATE INDEX IF NOT EXISTS "custom_quotes_createdAt_idx" ON "custom_quotes" ("createdAt");

CREATE TABLE IF NOT EXISTS "faqs" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "question" TEXT NOT NULL,
  "answer" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "site_settings" (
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

-- 3. Helper function for strict Admin RLS ------------------------------------

CREATE OR REPLACE FUNCTION public.is_lunder_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE u.id = auth.uid()::text
      AND u.role IN ('ADMIN', 'STAFF')
  );
$$;

-- 4. Enable Row Level Security (RLS) on all public-facing & admin tables -----

ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_images" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_variant_groups" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_variant_options" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_packs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_cross_sells" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "wilaya_tariffs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "promo_codes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_status_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "custom_quotes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reviews" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "faqs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "site_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "addresses" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "cost_configs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "printers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "print_jobs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "maintenance_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "suppliers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "purchases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "filament_materials" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "filaments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "stock_movements" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "production_bases" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "production_types" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "production_colors" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "production_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "production_checkouts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "quotations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "invoices" ENABLE ROW LEVEL SECURITY;

-- 5. Public READ policies (catalogue, wilayas, avis validés, FAQ, CMS) --------

DROP POLICY IF EXISTS "Public read active categories" ON "categories";
CREATE POLICY "Public read active categories" ON "categories"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read active products" ON "products";
CREATE POLICY "Public read active products" ON "products"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read active product images" ON "product_images";
CREATE POLICY "Public read active product images" ON "product_images"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read variant groups" ON "product_variant_groups";
CREATE POLICY "Public read variant groups" ON "product_variant_groups"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read variant options" ON "product_variant_options";
CREATE POLICY "Public read variant options" ON "product_variant_options"
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM "product_variant_groups" g
      JOIN "products" p ON p."id" = g."productId"
      WHERE g."id" = "groupId" AND p."isActive" = true
    )
  );

DROP POLICY IF EXISTS "Public read active packs" ON "product_packs";
CREATE POLICY "Public read active packs" ON "product_packs"
  FOR SELECT USING (
    "isActive" = true
    AND EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read cross sells" ON "product_cross_sells";
CREATE POLICY "Public read cross sells" ON "product_cross_sells"
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "productId" AND p."isActive" = true)
  );

DROP POLICY IF EXISTS "Public read active wilaya tariffs" ON "wilaya_tariffs";
CREATE POLICY "Public read active wilaya tariffs" ON "wilaya_tariffs"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read approved reviews" ON "reviews";
CREATE POLICY "Public read approved reviews" ON "reviews"
  FOR SELECT USING ("isApproved" = true);

DROP POLICY IF EXISTS "Public read active faqs" ON "faqs";
CREATE POLICY "Public read active faqs" ON "faqs"
  FOR SELECT USING ("isActive" = true);

DROP POLICY IF EXISTS "Public read site settings" ON "site_settings";
CREATE POLICY "Public read site settings" ON "site_settings"
  FOR SELECT USING (true);

-- 6. Public INSERT-ONLY policies (nouvelles commandes COD & devis Sur Mesure)

DROP POLICY IF EXISTS "Public insert COD orders" ON "orders";
CREATE POLICY "Public insert COD orders" ON "orders"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert COD order items" ON "order_items";
CREATE POLICY "Public insert COD order items" ON "order_items"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert initial status log" ON "order_status_logs";
CREATE POLICY "Public insert initial status log" ON "order_status_logs"
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Public insert custom quotes" ON "custom_quotes";
CREATE POLICY "Public insert custom quotes" ON "custom_quotes"
  FOR INSERT WITH CHECK (true);

-- 7. Full Admin policies (ALL operations for authenticated ADMIN/STAFF) -----

DO $$
DECLARE
  tbl TEXT;
  admin_tables TEXT[] := ARRAY[
    'categories', 'products', 'product_images', 'product_variant_groups',
    'product_variant_options', 'product_packs', 'product_cross_sells',
    'wilaya_tariffs', 'promo_codes', 'orders', 'order_items', 'order_status_logs',
    'custom_quotes', 'reviews', 'faqs', 'site_settings', 'users', 'addresses',
    'cost_configs', 'printers', 'print_jobs', 'maintenance_logs', 'suppliers',
    'purchases', 'filament_materials', 'filaments', 'stock_movements',
    'production_bases', 'production_types', 'production_colors',
    'production_logs', 'production_checkouts', 'quotations', 'invoices'
  ];
BEGIN
  FOREACH tbl IN ARRAY admin_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Admin full access %I" ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Admin full access %I" ON %I FOR ALL USING (public.is_lunder_admin()) WITH CHECK (public.is_lunder_admin());',
      tbl, tbl
    );
  END LOOP;
END $$;

-- 8. Storage buckets & policies (product-media & custom-3d-models) -----------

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
  FOR ALL USING (bucket_id = 'product-media' AND public.is_lunder_admin())
  WITH CHECK (bucket_id = 'product-media' AND public.is_lunder_admin());

DROP POLICY IF EXISTS "Public upload custom-3d-models" ON storage.objects;
CREATE POLICY "Public upload custom-3d-models" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'custom-3d-models');

DROP POLICY IF EXISTS "Admin read manage custom-3d-models" ON storage.objects;
CREATE POLICY "Admin read manage custom-3d-models" ON storage.objects
  FOR ALL USING (bucket_id = 'custom-3d-models' AND public.is_lunder_admin())
  WITH CHECK (bucket_id = 'custom-3d-models' AND public.is_lunder_admin());

-- 9. Default SiteSettings row (idempotent) -----------------------------------

INSERT INTO "site_settings" ("id")
VALUES ('default')
ON CONFLICT ("id") DO NOTHING;
