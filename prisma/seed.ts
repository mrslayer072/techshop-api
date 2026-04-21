/**
 * Database seed — runs via `npm run db:seed` (wires to `prisma.seed` in package.json).
 *
 * What it builds:
 *   - 5 categories (mobiles, laptops, headphones, tablets, accessories)
 *   - 50 products (10 per category, ≥2 with originalPrice to show discounts)
 *   - 1 admin user from ADMIN_EMAIL / ADMIN_PASSWORD env vars
 *
 * The seed is idempotent — each upsert keys on the slug/email so re-running
 * won't duplicate data. Safe to run after every `db:reset` in dev.
 */
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

// Placeholder image URL — the frontend substitutes real product images from
// its own /public directory. A single URL keeps the seed small.
const IMG =
  "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800&q=80";

// Spec placeholder — per spec, all specs are set to "—" so the UI shows a
// consistent table without having to invent per-product detail right now.
const DASH = "—";
const baseSpecs: Record<string, string> = {
  برند: DASH,
  مدل: DASH,
  رنگ: DASH,
  گارانتی: DASH,
  ساخت: DASH,
};

interface SeedProduct {
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  stock: number;
  featured: boolean;
}

const mobiles: SeedProduct[] = [
  {
    name: "iPhone 15 Pro Max 256GB",
    slug: "iphone-15-pro-max-256gb",
    description:
      "گوشی پرچم‌دار اپل با تراشه A17 Pro و دوربین تله‌فوتو ۵ برابر.",
    price: 82000000,
    originalPrice: 89000000,
    stock: 15,
    featured: true,
  },
  {
    name: "iPhone 15 Pro 128GB",
    slug: "iphone-15-pro-128gb",
    description: "قاب تیتانیومی و صفحه نمایش ۶.۱ اینچی ProMotion.",
    price: 68000000,
    stock: 22,
    featured: true,
  },
  {
    name: "Samsung Galaxy S24 Ultra",
    slug: "samsung-galaxy-s24-ultra",
    description: "اسنپدراگون ۸ نسل ۳ و قلم S Pen یکپارچه.",
    price: 74000000,
    originalPrice: 79000000,
    stock: 18,
    featured: true,
  },
  {
    name: "Samsung Galaxy S24+",
    slug: "samsung-galaxy-s24-plus",
    description: "نمایشگر Dynamic AMOLED 2X با نرخ تازه‌سازی ۱۲۰ هرتز.",
    price: 58000000,
    stock: 25,
    featured: false,
  },
  {
    name: "Google Pixel 8 Pro",
    slug: "google-pixel-8-pro",
    description: "دوربین محاسباتی گوگل و Android ۱۴ خالص.",
    price: 52000000,
    originalPrice: 56000000,
    stock: 12,
    featured: false,
  },
  {
    name: "Xiaomi 14 Ultra",
    slug: "xiaomi-14-ultra",
    description: "چهار لنز Leica و سنسور یک‌اینچی.",
    price: 46000000,
    stock: 20,
    featured: false,
  },
  {
    name: "OnePlus 12",
    slug: "oneplus-12",
    description: "شارژ سریع ۱۰۰ واتی و هواسازی جدید.",
    price: 38000000,
    stock: 17,
    featured: false,
  },
  {
    name: "Nothing Phone (2)",
    slug: "nothing-phone-2",
    description: "رابط Glyph با چراغ‌های قابل برنامه‌ریزی.",
    price: 28000000,
    stock: 14,
    featured: false,
  },
  {
    name: "iPhone 14 128GB",
    slug: "iphone-14-128gb",
    description: "مدل محبوب اپل با تراشه A15 Bionic.",
    price: 42000000,
    stock: 30,
    featured: false,
  },
  {
    name: "Samsung Galaxy A55",
    slug: "samsung-galaxy-a55",
    description: "گوشی میان‌رده با دوربین ۵۰ مگاپیکسلی.",
    price: 18000000,
    stock: 40,
    featured: false,
  },
];

const laptops: SeedProduct[] = [
  {
    name: "MacBook Pro 16 M3 Max",
    slug: "macbook-pro-16-m3-max",
    description: "لپ‌تاپ حرفه‌ای با تراشه M3 Max و نمایشگر Liquid Retina XDR.",
    price: 165000000,
    originalPrice: 178000000,
    stock: 8,
    featured: true,
  },
  {
    name: "MacBook Pro 14 M3 Pro",
    slug: "macbook-pro-14-m3-pro",
    description: "قدرت پردازشی بالا در بدنه قابل حمل.",
    price: 125000000,
    stock: 12,
    featured: true,
  },
  {
    name: "MacBook Air 15 M3",
    slug: "macbook-air-15-m3",
    description: "نازک و سبک با باتری تا ۱۸ ساعت.",
    price: 78000000,
    stock: 18,
    featured: true,
  },
  {
    name: "Dell XPS 15",
    slug: "dell-xps-15",
    description: "نمایشگر OLED 4K و Core i9 نسل ۱۳.",
    price: 92000000,
    originalPrice: 98000000,
    stock: 10,
    featured: false,
  },
  {
    name: "Dell XPS 13 Plus",
    slug: "dell-xps-13-plus",
    description: "طراحی فوق مدرن با صفحه کلید یکپارچه.",
    price: 68000000,
    stock: 14,
    featured: false,
  },
  {
    name: "Lenovo ThinkPad X1 Carbon Gen 12",
    slug: "lenovo-thinkpad-x1-carbon-gen-12",
    description: "لپ‌تاپ تجاری سبک با بدنه کربن‌فایبر.",
    price: 72000000,
    stock: 9,
    featured: false,
  },
  {
    name: "ASUS ROG Zephyrus G14",
    slug: "asus-rog-zephyrus-g14",
    description: "لپ‌تاپ گیمینگ با RTX 4070.",
    price: 85000000,
    originalPrice: 92000000,
    stock: 7,
    featured: false,
  },
  {
    name: "HP Spectre x360 14",
    slug: "hp-spectre-x360-14",
    description: "لپ‌تاپ ۲ در ۱ چرخشی با صفحه OLED.",
    price: 64000000,
    stock: 11,
    featured: false,
  },
  {
    name: "Microsoft Surface Laptop 5",
    slug: "microsoft-surface-laptop-5",
    description: "طراحی مینیمال با نمایشگر PixelSense.",
    price: 55000000,
    stock: 13,
    featured: false,
  },
  {
    name: "Acer Swift Go 14",
    slug: "acer-swift-go-14",
    description: "لپ‌تاپ اولترابوک مقرون‌به‌صرفه با Core Ultra 7.",
    price: 38000000,
    stock: 20,
    featured: false,
  },
];

const headphones: SeedProduct[] = [
  {
    name: "Sony WH-1000XM5",
    slug: "sony-wh-1000xm5",
    description: "هدفون بی‌سیم با نویزکنسلینگ برتر در کلاس خود.",
    price: 18500000,
    originalPrice: 21000000,
    stock: 25,
    featured: true,
  },
  {
    name: "Bose QuietComfort Ultra",
    slug: "bose-quietcomfort-ultra",
    description: "صدای فضایی Immersive Audio اختصاصی Bose.",
    price: 19800000,
    stock: 18,
    featured: true,
  },
  {
    name: "Apple AirPods Max",
    slug: "apple-airpods-max",
    description: "هدفون پریمیوم اپل با بدنه آلومینیومی.",
    price: 28500000,
    originalPrice: 31000000,
    stock: 10,
    featured: true,
  },
  {
    name: "Apple AirPods Pro (Gen 2)",
    slug: "apple-airpods-pro-gen-2",
    description: "ایرپاد پرو با کیس USB-C و MagSafe.",
    price: 9800000,
    stock: 35,
    featured: true,
  },
  {
    name: "Sony WF-1000XM5",
    slug: "sony-wf-1000xm5",
    description: "ایرپاد توگوشی سونی با ANC پیشرفته.",
    price: 11200000,
    stock: 22,
    featured: false,
  },
  {
    name: "Sennheiser Momentum 4",
    slug: "sennheiser-momentum-4",
    description: "صدای بالنس و باتری ۶۰ ساعته.",
    price: 16800000,
    stock: 14,
    featured: false,
  },
  {
    name: "Bose QuietComfort Earbuds II",
    slug: "bose-quietcomfort-earbuds-ii",
    description: "کوچک‌ترین ایرپاد با ANC رده‌بالا.",
    price: 12500000,
    originalPrice: 13800000,
    stock: 20,
    featured: false,
  },
  {
    name: "Samsung Galaxy Buds 2 Pro",
    slug: "samsung-galaxy-buds-2-pro",
    description: "صدای ۲۴-بیتی هایرز و طراحی ارگونومیک.",
    price: 7800000,
    stock: 28,
    featured: false,
  },
  {
    name: "Jabra Elite 10",
    slug: "jabra-elite-10",
    description: "ایرپاد دو-مایک با Dolby Atmos.",
    price: 8900000,
    stock: 17,
    featured: false,
  },
  {
    name: "Beats Studio Pro",
    slug: "beats-studio-pro",
    description: "هدفون روگوشی با صدای پرجزییات.",
    price: 14500000,
    stock: 12,
    featured: false,
  },
];

const tablets: SeedProduct[] = [
  {
    name: "iPad Pro 12.9 M2 256GB",
    slug: "ipad-pro-129-m2-256gb",
    description: "نمایشگر Mini-LED Liquid Retina XDR با تراشه M2.",
    price: 62000000,
    originalPrice: 68000000,
    stock: 12,
    featured: true,
  },
  {
    name: "iPad Air 11 M2 128GB",
    slug: "ipad-air-11-m2-128gb",
    description: "تبلت قدرتمند اپل با رنگ‌های جدید.",
    price: 38000000,
    stock: 18,
    featured: true,
  },
  {
    name: "iPad 10th Gen 64GB",
    slug: "ipad-10th-gen-64gb",
    description: "تبلت مقرون‌به‌صرفه اپل با USB-C.",
    price: 19500000,
    stock: 30,
    featured: false,
  },
  {
    name: "iPad mini 6",
    slug: "ipad-mini-6",
    description: "تبلت جمع‌وجور ۸.۳ اینچی.",
    price: 24500000,
    stock: 20,
    featured: false,
  },
  {
    name: "Samsung Galaxy Tab S9 Ultra",
    slug: "samsung-galaxy-tab-s9-ultra",
    description: "نمایشگر ۱۴.۶ اینچی AMOLED با قلم S Pen.",
    price: 56000000,
    originalPrice: 61000000,
    stock: 9,
    featured: true,
  },
  {
    name: "Samsung Galaxy Tab S9+",
    slug: "samsung-galaxy-tab-s9-plus",
    description: "تبلت اندروید پرچم‌دار با اسنپدراگون ۸ نسل ۲.",
    price: 42000000,
    stock: 15,
    featured: false,
  },
  {
    name: "Samsung Galaxy Tab A9+",
    slug: "samsung-galaxy-tab-a9-plus",
    description: "تبلت اقتصادی با نمایشگر ۱۱ اینچی.",
    price: 9800000,
    stock: 32,
    featured: false,
  },
  {
    name: "Xiaomi Pad 6",
    slug: "xiaomi-pad-6",
    description: "تبلت اندرویدی با نرخ تازه‌سازی ۱۴۴ هرتز.",
    price: 16800000,
    originalPrice: 18500000,
    stock: 24,
    featured: false,
  },
  {
    name: "Microsoft Surface Pro 9",
    slug: "microsoft-surface-pro-9",
    description: "تبلت ۲ در ۱ ویندوزی با Core i7.",
    price: 52000000,
    stock: 11,
    featured: false,
  },
  {
    name: "Lenovo Tab P12",
    slug: "lenovo-tab-p12",
    description: "تبلت سرگرمی با نمایشگر ۱۲.۷ اینچی 3K.",
    price: 18900000,
    stock: 19,
    featured: false,
  },
];

const accessories: SeedProduct[] = [
  {
    name: "Apple Watch Ultra 2",
    slug: "apple-watch-ultra-2",
    description: "ساعت هوشمند مخصوص ورزش‌های حرفه‌ای.",
    price: 38500000,
    originalPrice: 42000000,
    stock: 14,
    featured: true,
  },
  {
    name: "Apple Watch Series 9 45mm",
    slug: "apple-watch-series-9-45mm",
    description: "تراشه S9 و حرکت Double Tap.",
    price: 24500000,
    stock: 20,
    featured: true,
  },
  {
    name: "Samsung Galaxy Watch 6 Classic",
    slug: "samsung-galaxy-watch-6-classic",
    description: "ساعت هوشمند با رینگ گردان کلاسیک.",
    price: 17800000,
    stock: 16,
    featured: false,
  },
  {
    name: "MagSafe Charger 15W",
    slug: "magsafe-charger-15w",
    description: "شارژر مغناطیسی اصلی اپل.",
    price: 2890000,
    stock: 80,
    featured: false,
  },
  {
    name: "Anker 737 PowerCore 24K",
    slug: "anker-737-powercore-24k",
    description: "پاوربانک ۲۴۰۰۰ میلی‌آمپر با شارژ سریع ۱۴۰ وات.",
    price: 4800000,
    originalPrice: 5500000,
    stock: 35,
    featured: false,
  },
  {
    name: "Logitech MX Master 3S",
    slug: "logitech-mx-master-3s",
    description: "ماوس بی‌سیم حرفه‌ای با اسکرول MagSpeed.",
    price: 4200000,
    stock: 50,
    featured: false,
  },
  {
    name: "Keychron Q1 Pro",
    slug: "keychron-q1-pro",
    description: "کیبورد مکانیکی بی‌سیم با بدنه CNC آلومینیوم.",
    price: 6800000,
    originalPrice: 7400000,
    stock: 18,
    featured: false,
  },
  {
    name: "Samsung T9 Portable SSD 2TB",
    slug: "samsung-t9-portable-ssd-2tb",
    description: "حافظه اکسترنال با سرعت ۲۰۰۰ مگابایت بر ثانیه.",
    price: 11500000,
    stock: 22,
    featured: false,
  },
  {
    name: "CalDigit TS4 Thunderbolt Dock",
    slug: "caldigit-ts4-thunderbolt-dock",
    description: "داک ۱۸-پورته تاندربولت ۴.",
    price: 18900000,
    stock: 9,
    featured: false,
  },
  {
    name: "Belkin BoostCharge Pro 3-in-1",
    slug: "belkin-boostcharge-pro-3-in-1",
    description: "پایه شارژ مغناطیسی ۳ در ۱ برای آیفون، ساعت و ایرپاد.",
    price: 6400000,
    stock: 26,
    featured: false,
  },
];

async function main() {
  // 1. Categories — upsert so re-runs don't conflict.
  const categoryData = [
    { name: "موبایل", slug: "mobiles", seed: mobiles },
    { name: "لپ‌تاپ", slug: "laptops", seed: laptops },
    { name: "هدفون", slug: "headphones", seed: headphones },
    { name: "تبلت", slug: "tablets", seed: tablets },
    { name: "لوازم جانبی", slug: "accessories", seed: accessories },
  ];

  console.log("Seeding categories...");
  for (const c of categoryData) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name },
      create: { name: c.name, slug: c.slug },
    });
  }

  // 2. Products — upsert per slug, attached to their category.
  console.log("Seeding products...");
  for (const c of categoryData) {
    const category = await prisma.category.findUnique({
      where: { slug: c.slug },
    });
    if (!category) throw new Error(`Category ${c.slug} missing after upsert`);

    for (const p of c.seed) {
      const data: Prisma.ProductUpsertArgs["create"] = {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        originalPrice: p.originalPrice ?? null,
        image: IMG,
        stock: p.stock,
        featured: p.featured,
        specs: baseSpecs,
        categoryId: category.id,
      };
      await prisma.product.upsert({
        where: { slug: p.slug },
        update: {
          name: p.name,
          description: p.description,
          price: p.price,
          originalPrice: p.originalPrice ?? null,
          stock: p.stock,
          featured: p.featured,
          specs: baseSpecs,
          categoryId: category.id,
        },
        create: data,
      });
    }
  }

  // 3. Admin user from env. Password is hashed at seed time; the bare
  //    ADMIN_PASSWORD value only lives in memory during this script run.
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.warn(
      "ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping admin seed. Set them in .env and re-run.",
    );
  } else {
    console.log("Seeding admin user...");
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: { role: "ADMIN" },
      create: {
        email: adminEmail,
        name: "Administrator",
        passwordHash,
        role: "ADMIN",
      },
    });
  }

  const [cats, prods, users] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
    prisma.user.count(),
  ]);
  console.log(
    `Seed complete — ${cats} categories, ${prods} products, ${users} users.`,
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
