import {
  DEFAULT_LAYOUT_CONFIG,
  type PaymentInstructions,
  type StoreThemeConfig,
} from "@niwa/toko-validators";
import type { Database } from "./index";
import {
  customers,
  orderItems,
  orderPayments,
  orders,
  preorderBatches,
  productPrices,
  products,
  promotions,
  stores,
} from "./schema";

let demoSeeded = false;

export async function ensureDemoSeeded(db: Database): Promise<void> {
  if (demoSeeded) return;

  const existing = await db.select({ id: stores.id }).from(stores).limit(1);
  if (existing.length > 0) {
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
    notes: "Please include your Order Number in the transfer note for faster verification.",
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
            { platform: "instagram", url: "https://instagram.com/kopisenja.roastery" },
            { platform: "threads", url: "https://threads.net/@kopisenja.roastery" },
            { platform: "twitter", url: "https://x.com/kopisenja_id" },
            { platform: "bluesky", url: "https://bsky.app/profile/kopisenja.bsky.social" },
            { platform: "shopee", url: "https://shopee.co.id/kopisenjaroastery" },
            { platform: "tokopedia", url: "https://www.tokopedia.com/kopisenjaroastery" },
            { platform: "blibli", url: "https://www.blibli.com/merchant/kopi-senja-roastery" },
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
            { platform: "instagram", url: "https://instagram.com/tanahliat.studio" },
            { platform: "bluesky", url: "https://bsky.app/profile/tanahliat.bsky.social" },
            { platform: "tokopedia", url: "https://www.tokopedia.com/tanahliatstudio" },
            { platform: "shopee", url: "https://shopee.co.id/tanahliatstudio" },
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
          slug: "gayo-honey-250g",
          name: "Aceh Gayo Honey Process 250g",
          description:
            "Sweet brown sugar, ripe peach, and silky cocoa finish. Roasted light-medium for pour-over and AeroPress.",
          type: "ready_stock",
          stock_qty: 24,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_kopi_house",
          store_id: "store_demo_kopi",
          slug: "senja-house-blend-500g",
          name: "Senja House Espresso Blend 500g",
          description:
            "Balanced milk-friendly blend of West Java & Flores Arabica with toasted hazelnut and dark chocolate notes.",
          type: "ready_stock",
          stock_qty: 16,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_kopi_geisha",
          store_id: "store_demo_kopi",
          slug: "flores-geisha-microlot",
          name: "Flores Manggarai Geisha Micro-Lot 200g",
          description:
            "Ultra-limited jasmine, bergamot, and white tea floral lot. Roasted to order in our monthly pre-order batch.",
          type: "preorder",
          stock_qty: 0,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_keramik_mug",
          store_id: "store_demo_keramik",
          slug: "moss-glaze-stoneware-mug",
          name: "Moss Glaze Stoneware Mug (300ml)",
          description:
            "Hand-thrown speckled clay mug finished in satin botanical moss glaze. Microwave & dishwasher safe.",
          type: "preorder",
          stock_qty: 0,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
        {
          id: "prod_keramik_coaster",
          store_id: "store_demo_keramik",
          slug: "raw-clay-coaster-set",
          name: "Raw Terracotta Coaster Set (2 pcs)",
          description:
            "Absorbent unglazed stoneware coasters with cork backing, ready to ship immediately.",
          type: "ready_stock",
          stock_qty: 18,
          image_urls: "[]",
          is_active: true,
          created_at: pastMonth,
          updated_at: now,
        },
      ])
      .onConflictDoNothing(),
    db
      .insert(productPrices)
      .values([
        // Historical price audit trail for Aceh Gayo Honey
        {
          id: "price_gayo_v1",
          product_id: "prod_kopi_gayo",
          price: 115000,
          cost_price: 68000,
          effective_from: pastMonth,
          effective_to: pastWeek,
        },
        {
          id: "price_gayo_v2",
          product_id: "prod_kopi_gayo",
          price: 125000,
          cost_price: 72000,
          effective_from: pastWeek,
          effective_to: null,
        },
        {
          id: "price_house_v1",
          product_id: "prod_kopi_house",
          price: 195000,
          cost_price: 110000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_geisha_v1",
          product_id: "prod_kopi_geisha",
          price: 240000,
          cost_price: 145000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_mug_v1",
          product_id: "prod_keramik_mug",
          price: 185000,
          cost_price: 75000,
          effective_from: pastMonth,
          effective_to: null,
        },
        {
          id: "price_coaster_v1",
          product_id: "prod_keramik_coaster",
          price: 85000,
          cost_price: 32000,
          effective_from: pastMonth,
          effective_to: null,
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
          product_name_snapshot: "Aceh Gayo Honey Process 250g",
          unit_price_snapshot: 115000, // Historical price before increase to 125000!
          cost_price_snapshot: 68000,
          quantity: 2,
          line_total: 230000,
        },
        {
          id: "oi_demo_2",
          order_id: "ord_demo_dp_paid",
          product_id: "prod_kopi_geisha",
          product_name_snapshot: "Flores Manggarai Geisha Micro-Lot 200g",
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
}
