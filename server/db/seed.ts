import { getDb } from "./index";
import { product, inventoryLot, serial, bengkelPricing } from "./schema";
import { notInArray } from "drizzle-orm";

const PRODUCTS = [
  { sku: "VG-EXH-22108", title: "Knalpot Racing Stainless Free Flow", subtitle: "Universal 2 inci — Honda Brio, Jazz, Toyota Avanza", brand: "Custom Fabrication", category: "Knalpot", price: 1850000, badge: "READY", image: "/images/products/knalpot.jpg", specs: [{ label: "Material", value: "Stainless 304" }, { label: "Lokasi", value: "Rak E-01 Permata Puri" }], rak: "Rak E-01", qty: 6 },
  { sku: "VG-WHL-10418", title: "Velg Racing Putih 17 inci 5-Spoke", subtitle: "PCD 5x114.3 — Civic, CR-V, Innova", brand: "Racing Wheels", category: "Velg & Roda", price: 1250000, badge: "READY", image: "/images/products/velg.jpg", specs: [{ label: "Ukuran", value: "17 x 7.5J" }, { label: "Lokasi", value: "Rak W-02 Permata Puri" }], rak: "Rak W-02", qty: 8 },
  { sku: "VG-ENG-33427", title: "Cam Gear Adjustable HKS", subtitle: "Honda B/D/H Series DOHC VTEC", brand: "HKS", category: "Mesin", price: 2750000, badge: "GENUINE", image: "/images/products/camgear.jpg", specs: [{ label: "Adjustable", value: "±10 derajat" }, { label: "Lokasi", value: "Rak M-03 Permata Puri" }], rak: "Rak M-03", qty: 3 },
  { sku: "VG-SUS-61204", title: "Lower Arm & Tie Bar Set", subtitle: "Honda Civic EG/EK, Integra — set 4 pcs", brand: "Performance Suspension", category: "Suspensi", price: 1450000, badge: "READY", image: "/images/products/lowerarm.jpg", specs: [{ label: "Isi", value: "4 pcs per set" }, { label: "Lokasi", value: "Rak S-05 Permata Puri" }], rak: "Rak S-05", qty: 5 },
  { sku: "VG-INT-55112", title: "Setir Racing 350mm + Boss Kit", subtitle: "Universal — Honda, Toyota, Daihatsu", brand: "Aftermarket", category: "Interior", price: 950000, badge: "READY", image: "/images/products/setir.jpg", specs: [{ label: "Diameter", value: "350 mm" }, { label: "Lokasi", value: "Rak I-02 Permata Puri" }], rak: "Rak I-02", qty: 6 },
  { sku: "VG-ENG-77341", title: "Cover Klep VTEC Honda (Blue)", subtitle: "Honda B16/B18 DOHC VTEC", brand: "Honda", category: "Mesin", price: 1250000, badge: "GENUINE", image: "/images/products/klep.jpg", specs: [{ label: "Material", value: "Aluminium" }, { label: "Lokasi", value: "Rak M-04 Permata Puri" }], rak: "Rak M-04", qty: 4 },
];

async function main() {
  const db = getDb();
  for (const p of PRODUCTS) {
    // specs is a text column in json mode; pass pre-serialized JSON so the driver
    // doesn't send it as a Postgres array literal ({"{\"label\"...}"}).
    const specsJson = JSON.stringify(p.specs);
    await db.insert(product).values({ sku: p.sku, title: p.title, subtitle: p.subtitle, brand: p.brand, category: p.category, price: p.price, badge: p.badge, image: p.image, specs: specsJson as any }).onConflictDoUpdate({ target: product.sku, set: { title: p.title, subtitle: p.subtitle, brand: p.brand, category: p.category, price: p.price, badge: p.badge, image: p.image, specs: specsJson as any } });
    await db.insert(inventoryLot).values({ id: `lot_${p.sku}`, sku: p.sku, depotId: "SMG-01", rak: p.rak, qty: p.qty, reserved: 0 }).onConflictDoUpdate({ target: inventoryLot.id, set: { qty: p.qty, rak: p.rak } });
    // seed 2 serials per SKU
    for (let i = 1; i <= 2; i++) {
      const code = `VG-2026-${p.sku.slice(-4)}${String(i).padStart(2,"0")}`;
      await db.insert(serial).values({ code, sku: p.sku, verified: true }).onConflictDoNothing();
    }
    // seed B2B pricing tiers: tier-1 -8%, tier-2 -12%, tier-3 -18%
    const tiers: Array<[string, number]> = [["tier-1", 0.08], ["tier-2", 0.12], ["tier-3", 0.18]];
    for (const [tier, disc] of tiers) {
      const b2b = Math.round(p.price * (1 - disc));
      await db.insert(bengkelPricing).values({ id: `bp_${p.sku}_${tier}`, sku: p.sku, tier, price: b2b }).onConflictDoNothing();
    }
  }
  // The catalog mirrors the shop's real stock photos, so retire any SKU that is
  // no longer listed. Rows are kept (active=false) so past orders keep their
  // product reference instead of hitting the FK.
  await db.update(product).set({ active: false }).where(notInArray(product.sku, PRODUCTS.map((p) => p.sku)));
  console.log("seed done", PRODUCTS.length, "products + lots + serials + B2B pricing");
}
main().catch((e) => { console.error(e); process.exit(1); });
