import {
  DEFAULT_LAYOUT_CONFIG,
  type PaymentInstructions,
  type StoreThemeConfig,
} from "@niwa/toko-validators";
import { eq, isNull } from "drizzle-orm";
import type { Database } from "./index";
import {
  customers,
  orderItems,
  orderPayments,
  orders,
  preorderBatches,
  productAuditLogs,
  productPrices,
  products,
  productTags,
  productTypes,
  productVariants,
  promotions,
  stores,
} from "./schema";

export const SYSTEM_PRODUCT_TYPES = [
  {
    id: "ptype_sys_apparel",
    slug: "apparel",
    name: "Apparel",
    description: "T-shirts, outerwear, knitwear, and wearable garments",
  },
  {
    id: "ptype_sys_food_beverage",
    slug: "food-beverage",
    name: "Food & Beverage",
    description: "Artisanal snacks, baked goods, sauces, and pantry items",
  },
  {
    id: "ptype_sys_coffee_tea",
    slug: "coffee-tea",
    name: "Coffee & Tea",
    description: "Single-origin beans, house blends, matcha, and loose-leaf tea",
  },
  {
    id: "ptype_sys_home_living",
    slug: "home-living",
    name: "Home & Living",
    description: "Ceramics, tableware, candles, textiles, and home decor",
  },
  {
    id: "ptype_sys_accessories",
    slug: "accessories",
    name: "Accessories",
    description: "Bags, jewelry, hats, belts, and everyday carry",
  },
  {
    id: "ptype_sys_beauty_care",
    slug: "beauty-care",
    name: "Beauty & Care",
    description: "Skincare, body care, soaps, and fragrances",
  },
  {
    id: "ptype_sys_electronics",
    slug: "electronics",
    name: "Electronics",
    description: "Gadgets, audio gear, desk accessories, and peripherals",
  },
  {
    id: "ptype_sys_crafts_art",
    slug: "crafts-art",
    name: "Crafts & Art",
    description: "Prints, illustrations, handmade woodwork, and collectibles",
  },
  {
    id: "ptype_sys_books_stationery",
    slug: "books-stationery",
    name: "Books & Stationery",
    description: "Zines, notebooks, pens, stickers, and paper goods",
  },
  {
    id: "ptype_sys_digital_goods",
    slug: "digital-goods",
    name: "Digital Goods",
    description: "Templates, presets, e-books, and downloadable assets",
  },
] as const;

let systemTypesSeeded = false;
let demoSeeded = false;
let variantsBackfilled = false;

export async function ensureSystemProductTypesSeeded(
  db: Database
): Promise<void> {
  if (systemTypesSeeded) return;
  const now = new Date().toISOString();
  await db
    .insert(productTypes)
    .values(
      SYSTEM_PRODUCT_TYPES.map((t) => ({
        id: t.id,
        store_id: null,
        slug: t.slug,
        name: t.name,
        description: t.description,
        is_system: true,
        created_at: now,
        updated_at: now,
      }))
    )
    .onConflictDoNothing();
  systemTypesSeeded = true;
}

export async function ensureProductVariantsBackfilled(
  db: Database
): Promise<void> {
  if (variantsBackfilled) return;
  const allProducts = await db.select().from(products);
  if (allProducts.length === 0) {
    variantsBackfilled = true;
    return;
  }

  const allVariants = await db
    .select({ product_id: productVariants.product_id })
    .from(productVariants);
  const productsWithVariants = new Set(allVariants.map((v) => v.product_id));

  const missingProducts = allProducts.filter(
    (p) => !productsWithVariants.has(p.id) || !p.product_code
  );
  if (missingProducts.length === 0) {
    variantsBackfilled = true;
    return;
  }

  const now = new Date().toISOString();
  const perStoreCounter = new Map<string, number>();

  for (const prod of missingProducts) {
    const seq = (perStoreCounter.get(prod.store_id) ?? 0) + 1;
    perStoreCounter.set(prod.store_id, seq);

    if (!prod.product_code) {
      const code = `PRD-${String(seq).padStart(4, "0")}-${prod.id.slice(-4).toUpperCase()}`;
      await db
        .update(products)
        .set({ product_code: code })
        .where(eq(products.id, prod.id));
    }

    if (!productsWithVariants.has(prod.id)) {
      const variantId = `var_def_${prod.id}`;
      await db
        .insert(productVariants)
        .values({
          id: variantId,
          product_id: prod.id,
          store_id: prod.store_id,
          sku: null,
          label: "Default",
          is_default: true,
          is_active: true,
          stock_qty: prod.stock_qty,
          color_name: null,
          color_hex: null,
          size: null,
          weight_kg: null,
          dimensions_cm: null,
          custom_attributes: "[]",
          image_url: null,
          sort_order: 0,
          created_at: prod.created_at || now,
          updated_at: prod.updated_at || now,
        })
        .onConflictDoNothing();

      await db
        .update(productPrices)
        .set({ variant_id: variantId })
        .where(isNull(productPrices.variant_id));
    }
  }

  variantsBackfilled = true;
}

export async function ensureDemoSeeded(db: Database): Promise<void> {
  await ensureSystemProductTypesSeeded(db);

  if (demoSeeded) return;

  const existing = await db.select({ id: stores.id }).from(stores).limit(1);
  if (existing.length > 0) {
    await ensureProductVariantsBackfilled(db);
    demoSeeded = true;
    return;
  }

  const now = new Date().toISOString();
  const pastMonth = new Date(Date.now() - 30 * 86400_000).toISOString();
  const pastWeek = new Date(Date.now() - 7 * 86400_000).toISOString();
  const nextMonth = new Date(Date.now() + 30 * 86400_000).toISOString();
  const shipDate = new Date(Date.now() + 21 * 86400_000)
    .toISOString()
    .slice(0, 10);

  const kopiPayment: PaymentInstructions = {
    bank_accounts: [
      {
        bank_name: "BCA",
        account_number: "5270819204",
        account_holder: "Kopi Senja Roastery",
      },
      {
        bank_name: "Mandiri",
        account_number: "1300028491022",
        account_holder: "Kopi Senja Roastery",
      },
    ],
    qris_url: null,
    notes:
      "Please include your Order Number in the transfer note for faster verification.",
  };

  const kopiTheme: StoreThemeConfig = {
    preset: "teal",
    primary_color: "#2F6F68",
    accent_color: "#458982",
    radius: "md",
  };

  const keramikPayment: PaymentInstructions = {
    bank_accounts: [
      {
        bank_name: "BCA",
        account_number: "8841209341",
        account_holder: "Tanah Liat Studio",
      },
    ],
    qris_url: null,
    notes: "DP 50% locks your kiln slot. Settlement is due before packing.",
  };

  const keramikTheme: StoreThemeConfig = {
    preset: "terracotta",
    primary_color: "#AD4D2E",
    accent_color: "#B85535",
    radius: "lg",
  };

  await db.batch([
    db
      .insert(stores)
      .values([
        {
          id: "store_demo_kopi",
          owner_user_id: "demo-owner",
          slug: "kopi-senja",
          name: "Kopi Senja Roastery",
          bio: "Small-batch single-origin Arabica roasted weekly in Bandung. Ready-stock beans and limited micro-lot pre-orders.",
          whatsapp_number: "6281234567890",
          banner_url: null,
          logo_url: null,
          payment_instructions: JSON.stringify(kopiPayment),
          social_links: JSON.stringify([
            {
              platform: "instagram",
              url: "https://instagram.com/kopisenja.roastery",
            },
            {
              platform: "threads",
              url: "https://threads.net/@kopisenja.roastery",
            },
            { platform: "twitter", url: "https://x.com/kopisenja_id" },
            {
              platform: "bluesky",
              url: "https://bsky.app/profile/kopisenja.bsky.social",
            },
            {
              platform: "shopee",
              url: "https://shopee.co.id/kopisenjaroastery",
            },
            {
              platform: "tokopedia",
              url: "https://www.tokopedia.com/kopisenjaroastery",
            },
            {
              platform: "blibli",
              url: "https://www.blibli.com/merchant/kopi-senja-roastery",
            },
          ]),
          theme_config: JSON.stringify(kopiTheme),
          layout_config: JSON.stringify(DEFAULT_LAYOUT_CONFIG),
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "store_demo_keramik",
          owner_user_id: "demo-owner",
          slug: "tanah-liat",
          name: "Tanah Liat Studio",
          bio: "Wheel-thrown stoneware mugs, matcha bowls, and pour-over drippers fired in small monthly kiln batches.",
          whatsapp_number: "6281987654321",
          banner_url: null,
          logo_url: null,
          payment_instructions: JSON.stringify(keramikPayment),
          social_links: JSON.stringify([
            {
              platform: "instagram",
              url: "https://instagram.com/tanahliat.studio",
            },
            {
              platform: "bluesky",
              url: "https://bsky.app/profile/tanahliat.bsky.social",
            },
            {
              platform: "tokopedia",
              url: "https://www.tokopedia.com/tanahliatstudio",
            },
            {
              platform: "shopee",
              url: "https://shopee.co.id/tanahliatstudio",
            },
          ]),
          theme_config: JSON.stringify(keramikTheme),
          layout_config: JSON.stringify(DEFAULT_LAYOUT_CONFIG),
          created_at: pastMonth,
          updated_at: now,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(products)
      .values([
        {
          id: "prod_kopi_gayo",
          store_id: "store_demo_kopi",
          product_code: "KS-GAYO-01",
          slug: "gayo-honey-250g",
          name: "Aceh Gayo Honey Process",
          description:
            "Sweet brown sugar, ripe peach, and silky cocoa finish. Roasted light-medium for pour-over and AeroPress.",
          type: "ready_stock",
          product_type_id: "ptype_sys_coffee_tea",
          stock_qty: 34,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_kopi_house",
          store_id: "store_demo_kopi",
          product_code: "KS-HOUSE-02",
          slug: "senja-house-blend-500g",
          name: "Senja House Espresso Blend 500g",
          description:
            "Balanced milk-friendly blend of West Java & Flores Arabica with toasted hazelnut and dark chocolate notes.",
          type: "ready_stock",
          product_type_id: "ptype_sys_coffee_tea",
          stock_qty: 16,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_kopi_geisha",
          store_id: "store_demo_kopi",
          product_code: "KS-GEISHA-03",
          slug: "flores-geisha-microlot",
          name: "Flores Manggarai Geisha Micro-Lot 200g",
          description:
            "Ultra-limited jasmine, bergamot, and white tea floral lot. Roasted to order in our monthly pre-order batch.",
          type: "preorder",
          product_type_id: "ptype_sys_coffee_tea",
          stock_qty: 0,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_keramik_mug",
          store_id: "store_demo_keramik",
          product_code: "TL-MUG-01",
          slug: "moss-glaze-stoneware-mug",
          name: "Stoneware Glaze Mug (300ml)",
          description:
            "Hand-thrown speckled clay mug finished in satin botanical glaze. Microwave & dishwasher safe.",
          type: "preorder",
          product_type_id: "ptype_sys_home_living",
          stock_qty: 0,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_keramik_coaster",
          store_id: "store_demo_keramik",
          product_code: "TL-CST-02",
          slug: "raw-clay-coaster-set",
          name: "Raw Terracotta Coaster Set (2 pcs)",
          description:
            "Absorbent unglazed stoneware coasters with cork backing, ready to ship immediately.",
          type: "ready_stock",
          product_type_id: "ptype_sys_home_living",
          stock_qty: 18,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(productVariants)
      .values([
        {
          id: "var_gayo_250",
          product_id: "prod_kopi_gayo",
          store_id: "store_demo_kopi",
          sku: "KS-GAYO-250",
          label: "250g Whole Bean",
          is_default: true,
          is_active: true,
          stock_qty: 24,
          color_name: null,
          color_hex: null,
          size: "250g",
          weight_kg: 0.28,
          dimensions_cm: JSON.stringify({ length: 16, width: 9, height: 6 }),
          custom_attributes: JSON.stringify([
            { key: "Roast", value: "Light-Medium" },
            { key: "Grind", value: "Whole Bean" },
          ]),
          image_url: null,
          sort_order: 0,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "var_gayo_500",
          product_id: "prod_kopi_gayo",
          store_id: "store_demo_kopi",
          sku: "KS-GAYO-500",
          label: "500g Whole Bean",
          is_default: false,
          is_active: true,
          stock_qty: 10,
          color_name: null,
          color_hex: null,
          size: "500g",
          weight_kg: 0.55,
          dimensions_cm: JSON.stringify({ length: 22, width: 12, height: 8 }),
          custom_attributes: JSON.stringify([
            { key: "Roast", value: "Light-Medium" },
            { key: "Grind", value: "Whole Bean" },
          ]),
          image_url: null,
          sort_order: 1,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "var_house_500",
          product_id: "prod_kopi_house",
          store_id: "store_demo_kopi",
          sku: "KS-HOUSE-500",
          label: "500g Default",
          is_default: true,
          is_active: true,
          stock_qty: 16,
          color_name: null,
          color_hex: null,
          size: "500g",
          weight_kg: 0.55,
          dimensions_cm: JSON.stringify({ length: 22, width: 12, height: 8 }),
          custom_attributes: JSON.stringify([
            { key: "Roast", value: "Medium-Dark" },
          ]),
          image_url: null,
          sort_order: 0,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "var_geisha_200",
          product_id: "prod_kopi_geisha",
          store_id: "store_demo_kopi",
          sku: "KS-GEISHA-200",
          label: "200g Micro-Lot",
          is_default: true,
          is_active: true,
          stock_qty: 0,
          color_name: null,
          color_hex: null,
          size: "200g",
          weight_kg: 0.24,
          dimensions_cm: JSON.stringify({ length: 15, width: 8, height: 5 }),
          custom_attributes: JSON.stringify([
            { key: "Process", value: "Washed" },
          ]),
          image_url: null,
          sort_order: 0,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "var_mug_moss",
          product_id: "prod_keramik_mug",
          store_id: "store_demo_keramik",
          sku: "TL-MUG-MOSS",
          label: "Moss Glaze",
          is_default: true,
          is_active: true,
          stock_qty: 0,
          color_name: "Moss",
          color_hex: "#6B7F6E",
          size: null,
          weight_kg: 0.38,
          dimensions_cm: JSON.stringify({ length: 9, width: 9, height: 10 }),
          custom_attributes: JSON.stringify([
            { key: "Volume", value: "300ml" },
            { key: "Clay", value: "Speckled Stoneware" },
          ]),
          image_url: null,
          sort_order: 0,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "var_mug_gold",
          product_id: "prod_keramik_mug",
          store_id: "store_demo_keramik",
          sku: "TL-MUG-GOLD",
          label: "Kintsugi Gold Rim",
          is_default: false,
          is_active: true,
          stock_qty: 0,
          color_name: "Gold",
          color_hex: "#C89B3C",
          size: null,
          weight_kg: 0.39,
          dimensions_cm: JSON.stringify({ length: 9, width: 9, height: 10 }),
          custom_attributes: JSON.stringify([
            { key: "Volume", value: "300ml" },
            { key: "Finish", value: "24k Luster Rim" },
          ]),
          image_url: null,
          sort_order: 1,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "var_coaster_default",
          product_id: "prod_keramik_coaster",
          store_id: "store_demo_keramik",
          sku: "TL-CST-RAW",
          label: "Raw Terracotta",
          is_default: true,
          is_active: true,
          stock_qty: 18,
          color_name: "Terracotta",
          color_hex: "#B85535",
          size: null,
          weight_kg: 0.22,
          dimensions_cm: JSON.stringify({ length: 10, width: 10, height: 1 }),
          custom_attributes: JSON.stringify([
            { key: "Set", value: "2 pieces" },
          ]),
          image_url: null,
          sort_order: 0,
          created_at: pastMonth,
          updated_at: now,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(productPrices)
      .values([
        {
          id: "price_gayo_v1",
          product_id: "prod_kopi_gayo",
          variant_id: "var_gayo_250",
          price: 115000,
          cost_price: 68000,
          effective_from: pastMonth,
          effective_to: pastWeek,
        },
        {
          id: "price_gayo_v2",
          product_id: "prod_kopi_gayo",
          variant_id: "var_gayo_250",
          price: 125000,
          cost_price: 72000,
          effective_from: pastWeek,
          effective_to: null,
        },
        {
          id: "price_gayo_500_v1",
          product_id: "prod_kopi_gayo",
          variant_id: "var_gayo_500",
          price: 235000,
          cost_price: 132000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_house_v1",
          product_id: "prod_kopi_house",
          variant_id: "var_house_500",
          price: 195000,
          cost_price: 110000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_geisha_v1",
          product_id: "prod_kopi_geisha",
          variant_id: "var_geisha_200",
          price: 240000,
          cost_price: 145000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_mug_moss_v1",
          product_id: "prod_keramik_mug",
          variant_id: "var_mug_moss",
          price: 185000,
          cost_price: 75000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_mug_gold_v1",
          product_id: "prod_keramik_mug",
          variant_id: "var_mug_gold",
          price: 225000,
          cost_price: 98000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_coaster_v1",
          product_id: "prod_keramik_coaster",
          variant_id: "var_coaster_default",
          price: 85000,
          cost_price: 32000,
          effective_from: pastMonth,
          effective_to: null,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(productTags)
      .values([
        {
          id: "ptag_1",
          store_id: "store_demo_kopi",
          product_id: "prod_kopi_gayo",
          tag: "single-origin",
          created_at: pastMonth,
        },
        {
          id: "ptag_2",
          store_id: "store_demo_kopi",
          product_id: "prod_kopi_gayo",
          tag: "pour-over",
          created_at: pastMonth,
        },
        {
          id: "ptag_3",
          store_id: "store_demo_kopi",
          product_id: "prod_kopi_house",
          tag: "espresso",
          created_at: pastMonth,
        },
        {
          id: "ptag_4",
          store_id: "store_demo_kopi",
          product_id: "prod_kopi_geisha",
          tag: "microlot",
          created_at: pastMonth,
        },
        {
          id: "ptag_5",
          store_id: "store_demo_keramik",
          product_id: "prod_keramik_mug",
          tag: "handmade",
          created_at: pastMonth,
        },
        {
          id: "ptag_6",
          store_id: "store_demo_keramik",
          product_id: "prod_keramik_mug",
          tag: "stoneware",
          created_at: pastMonth,
        },
        {
          id: "ptag_7",
          store_id: "store_demo_keramik",
          product_id: "prod_keramik_coaster",
          tag: "handmade",
          created_at: pastMonth,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(productAuditLogs)
      .values([
        {
          id: "paudit_demo_1",
          store_id: "store_demo_kopi",
          product_id: "prod_kopi_gayo",
          product_code_snapshot: "KS-GAYO-01",
          product_name_snapshot: "Aceh Gayo Honey Process",
          variant_id: "var_gayo_250",
          variant_label_snapshot: "250g Whole Bean",
          actor_user_id: "demo-owner",
          actor_email: "owner@kopisenja.id",
          action: "variant.price_changed",
          changes: JSON.stringify({
            price: { before: 115000, after: 125000 },
            cost_price: { before: 68000, after: 72000 },
          }),
          created_at: pastWeek,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(preorderBatches)
      .values([
        {
          id: "batch_kopi_geisha_1",
          store_id: "store_demo_kopi",
          product_id: "prod_kopi_geisha",
          batch_name: "Batch 1 — December Harvest Roast",
          open_at: pastWeek,
          close_at: nextMonth,
          max_quota: 30,
          reserved_qty: 12,
          estimated_ship_date: shipDate,
          allow_dp: true,
          dp_percentage: 50,
          status: "open",
        },
        {
          id: "batch_keramik_kiln_4",
          store_id: "store_demo_keramik",
          product_id: "prod_keramik_mug",
          batch_name: "Kiln Firing #04 — Winter Moss",
          open_at: pastWeek,
          close_at: nextMonth,
          max_quota: 20,
          reserved_qty: 7,
          estimated_ship_date: shipDate,
          allow_dp: true,
          dp_percentage: 50,
          status: "open",
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(promotions)
      .values([
        {
          id: "promo_kopi_voucher",
          store_id: "store_demo_kopi",
          type: "voucher",
          code: "SENJA10",
          target_product_id: null,
          discount_type: "percentage",
          discount_value: 10,
          min_order_amount: 100000,
          max_uses: 100,
          used_count: 2,
          starts_at: pastWeek,
          ends_at: nextMonth,
          is_active: true,
        },
        {
          id: "promo_kopi_item",
          store_id: "store_demo_kopi",
          type: "item_discount",
          code: null,
          target_product_id: "prod_kopi_house",
          discount_type: "fixed",
          discount_value: 15000,
          min_order_amount: 0,
          max_uses: null,
          used_count: 0,
          starts_at: pastWeek,
          ends_at: nextMonth,
          is_active: true,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(customers)
      .values([
        {
          id: "cust_demo_1",
          store_id: "store_demo_kopi",
          name: "Raka Pratama",
          phone: "628122334455",
          email: "raka@example.com",
          address: "Jl. Dago No. 42, Bandung",
          created_at: pastWeek,
          updated_at: pastWeek,
        },
        {
          id: "cust_demo_2",
          store_id: "store_demo_kopi",
          name: "Nadia Putri",
          phone: "628133445566",
          email: "nadia@example.com",
          address: "Jl. Kemang Raya No. 18, Jakarta Selatan",
          created_at: pastWeek,
          updated_at: now,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(orders)
      .values([
        {
          id: "ord_demo_completed",
          store_id: "store_demo_kopi",
          customer_id: "cust_demo_1",
          order_number: "TK-20261121-001",
          order_token: "demo_completed_tok_98a7f6e5d4c3b2a1",
          order_type: "ready_stock",
          preorder_batch_id: null,
          channel: "microsite",
          subtotal: 230000,
          promo_id: null,
          discount_amount: 0,
          shipping_fee: 15000,
          total_amount: 245000,
          payment_plan: "full",
          dp_amount_due: 0,
          status: "completed",
          notes: "Whole bean please",
          created_at: pastWeek,
          updated_at: pastWeek,
        },
        {
          id: "ord_demo_dp_paid",
          store_id: "store_demo_kopi",
          customer_id: "cust_demo_2",
          order_number: "TK-20261128-002",
          order_token: "demo_dp_paid_tok_12b3c4d5e6f7a8b9",
          order_type: "preorder",
          preorder_batch_id: "batch_kopi_geisha_1",
          channel: "microsite",
          subtotal: 480000,
          promo_id: "promo_kopi_voucher",
          discount_amount: 48000,
          shipping_fee: 0,
          total_amount: 432000,
          payment_plan: "dp",
          dp_amount_due: 216000,
          status: "dp_paid",
          notes: "Medium grind for V60",
          created_at: now,
          updated_at: now,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(orderItems)
      .values([
        {
          id: "oi_demo_1",
          order_id: "ord_demo_completed",
          product_id: "prod_kopi_gayo",
          variant_id: "var_gayo_250",
          product_code_snapshot: "KS-GAYO-01",
          product_name_snapshot: "Aceh Gayo Honey Process",
          variant_label_snapshot: "250g Whole Bean",
          unit_price_snapshot: 115000,
          cost_price_snapshot: 68000,
          quantity: 2,
          line_total: 230000,
        },
        {
          id: "oi_demo_2",
          order_id: "ord_demo_dp_paid",
          product_id: "prod_kopi_geisha",
          variant_id: "var_geisha_200",
          product_code_snapshot: "KS-GEISHA-03",
          product_name_snapshot: "Flores Manggarai Geisha Micro-Lot 200g",
          variant_label_snapshot: "200g Micro-Lot",
          unit_price_snapshot: 240000,
          cost_price_snapshot: 145000,
          quantity: 2,
          line_total: 480000,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(orderPayments)
      .values([
        {
          id: "pay_demo_1",
          order_id: "ord_demo_completed",
          payment_stage: "full",
          amount: 245000,
          proof_url: null,
          status: "verified",
          verified_by: "demo-owner",
          verified_at: pastWeek,
          rejection_reason: null,
          created_at: pastWeek,
        },
        {
          id: "pay_demo_2",
          order_id: "ord_demo_dp_paid",
          payment_stage: "dp",
          amount: 216000,
          proof_url: null,
          status: "verified",
          verified_by: "demo-owner",
          verified_at: now,
          rejection_reason: null,
          created_at: now,
        },
      ])
      .onConflictDoNothing(),
  ]);

  demoSeeded = true;
  variantsBackfilled = true;
}
