-- AlterTable
ALTER TABLE "order_items" ADD COLUMN "packLabel" TEXT;
ALTER TABLE "order_items" ADD COLUMN "productNameSnapshot" TEXT;
ALTER TABLE "order_items" ADD COLUMN "selectedVariants" TEXT;

-- CreateTable
CREATE TABLE "product_variant_groups" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'SELECT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "product_variant_groups_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_variant_options" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "groupId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "colorHex" TEXT,
    "imageUrl" TEXT,
    "priceDelta" DECIMAL NOT NULL DEFAULT 0,
    "stockStatus" TEXT NOT NULL DEFAULT 'IN_STOCK',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "product_variant_options_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "product_variant_groups" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_packs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "packPrice" DECIMAL NOT NULL,
    "badge" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "product_packs_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "product_cross_sells" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "relatedProductId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "product_cross_sells_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "product_cross_sells_relatedProductId_fkey" FOREIGN KEY ("relatedProductId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "wilaya_tariffs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" INTEGER NOT NULL,
    "nameFr" TEXT NOT NULL,
    "nameAr" TEXT,
    "stopDeskFee" DECIMAL NOT NULL,
    "homeDeliveryFee" DECIMAL NOT NULL,
    "freeShippingThreshold" DECIMAL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "promo_codes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "discountType" TEXT NOT NULL DEFAULT 'PERCENT',
    "discountValue" DECIMAL NOT NULL,
    "minOrderAmount" DECIMAL,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "custom_quotes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "quoteCode" TEXT NOT NULL,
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
    "estimatedPrice" DECIMAL,
    "quotedPrice" DECIMAL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "adminNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "faqs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "site_settings" (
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
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_orders" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "orderNumber" TEXT NOT NULL,
    "userId" TEXT,
    "addressId" TEXT,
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
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "subtotal" DECIMAL NOT NULL,
    "shippingFee" DECIMAL NOT NULL DEFAULT 0,
    "electricityFee" DECIMAL NOT NULL DEFAULT 0,
    "discount" DECIMAL NOT NULL DEFAULT 0,
    "total" DECIMAL NOT NULL,
    "notes" TEXT,
    "trackingNumber" TEXT,
    "printedPhotoUrl" TEXT,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "orders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "orders_addressId_fkey" FOREIGN KEY ("addressId") REFERENCES "addresses" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_orders" ("addressId", "createdAt", "deletedAt", "discount", "electricityFee", "id", "notes", "orderNumber", "printedPhotoUrl", "shippingFee", "status", "subtotal", "total", "trackingNumber", "updatedAt", "userId") SELECT "addressId", "createdAt", "deletedAt", "discount", "electricityFee", "id", "notes", "orderNumber", "printedPhotoUrl", "shippingFee", "status", "subtotal", "total", "trackingNumber", "updatedAt", "userId" FROM "orders";
DROP TABLE "orders";
ALTER TABLE "new_orders" RENAME TO "orders";
CREATE UNIQUE INDEX "orders_orderNumber_key" ON "orders"("orderNumber");
CREATE INDEX "orders_userId_idx" ON "orders"("userId");
CREATE INDEX "orders_customerPhone_idx" ON "orders"("customerPhone");
CREATE INDEX "orders_status_idx" ON "orders"("status");
CREATE INDEX "orders_createdAt_idx" ON "orders"("createdAt");
CREATE TABLE "new_products" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "categoryId" TEXT NOT NULL,
    "basePrice" DECIMAL NOT NULL,
    "salePrice" DECIMAL,
    "sku" TEXT NOT NULL,
    "stockQuantity" INTEGER NOT NULL DEFAULT 0,
    "stockStatus" TEXT NOT NULL DEFAULT 'IN_STOCK',
    "badge" TEXT,
    "videoUrl" TEXT,
    "isNewArrival" BOOLEAN NOT NULL DEFAULT false,
    "isBestSeller" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "weight" REAL,
    "dimensions" TEXT,
    "tags" TEXT DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "products_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_products" ("basePrice", "categoryId", "createdAt", "description", "dimensions", "id", "isActive", "isFeatured", "name", "salePrice", "sku", "slug", "stockQuantity", "tags", "updatedAt", "weight") SELECT "basePrice", "categoryId", "createdAt", "description", "dimensions", "id", "isActive", "isFeatured", "name", "salePrice", "sku", "slug", "stockQuantity", "tags", "updatedAt", "weight" FROM "products";
DROP TABLE "products";
ALTER TABLE "new_products" RENAME TO "products";
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");
CREATE UNIQUE INDEX "products_sku_key" ON "products"("sku");
CREATE INDEX "products_categoryId_idx" ON "products"("categoryId");
CREATE TABLE "new_reviews" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT,
    "userId" TEXT,
    "authorName" TEXT,
    "wilayaName" TEXT,
    "photoUrl" TEXT,
    "rating" INTEGER NOT NULL,
    "title" TEXT,
    "body" TEXT,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "isFeaturedHome" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reviews_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_reviews" ("body", "createdAt", "id", "isApproved", "productId", "rating", "title", "userId") SELECT "body", "createdAt", "id", "isApproved", "productId", "rating", "title", "userId" FROM "reviews";
DROP TABLE "reviews";
ALTER TABLE "new_reviews" RENAME TO "reviews";
CREATE UNIQUE INDEX "reviews_productId_userId_key" ON "reviews"("productId", "userId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "product_variant_groups_productId_idx" ON "product_variant_groups"("productId");

-- CreateIndex
CREATE INDEX "product_variant_options_groupId_idx" ON "product_variant_options"("groupId");

-- CreateIndex
CREATE INDEX "product_packs_productId_idx" ON "product_packs"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "product_cross_sells_productId_relatedProductId_key" ON "product_cross_sells"("productId", "relatedProductId");

-- CreateIndex
CREATE UNIQUE INDEX "wilaya_tariffs_code_key" ON "wilaya_tariffs"("code");

-- CreateIndex
CREATE UNIQUE INDEX "promo_codes_code_key" ON "promo_codes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "custom_quotes_quoteCode_key" ON "custom_quotes"("quoteCode");

-- CreateIndex
CREATE INDEX "custom_quotes_status_idx" ON "custom_quotes"("status");

-- CreateIndex
CREATE INDEX "custom_quotes_createdAt_idx" ON "custom_quotes"("createdAt");
