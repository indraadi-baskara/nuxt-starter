export type Product = {
  id: string
  sku: string
  title: string
  subtitle: string
  brand: string
  category: string
  price: string
  compareAt?: string
  badge?: string
  image?: string
  specs: Array<{ label: string; value: string }>
  b2bPrice?: string
  b2bTier?: string
  priceOriginal?: string
}

const SEED: Product[] = [
  { id: "2108", sku: "VG-EXH-22108", title: "Knalpot Racing Stainless Free Flow", subtitle: "Universal 2 inci — Honda Brio, Jazz, Toyota Avanza", brand: "Custom Fabrication", category: "Knalpot", price: "Rp 1.850.000", badge: "READY", image: "/images/products/knalpot.jpg", specs: [{ label: "Material", value: "Stainless 304" }, { label: "Lokasi", value: "Rak E-01 Permata Puri" }] },
  { id: "0418", sku: "VG-WHL-10418", title: "Velg Racing Putih 17 inci 5-Spoke", subtitle: "PCD 5x114.3 — Civic, CR-V, Innova", brand: "Racing Wheels", category: "Velg & Roda", price: "Rp 1.250.000", badge: "READY", image: "/images/products/velg.jpg", specs: [{ label: "Ukuran", value: "17 x 7.5J" }, { label: "Lokasi", value: "Rak W-02 Permata Puri" }] },
  { id: "3427", sku: "VG-ENG-33427", title: "Cam Gear Adjustable HKS", subtitle: "Honda B/D/H Series DOHC VTEC", brand: "HKS", category: "Mesin", price: "Rp 2.750.000", badge: "GENUINE", image: "/images/products/camgear.jpg", specs: [{ label: "Adjustable", value: "±10 derajat" }, { label: "Lokasi", value: "Rak M-03 Permata Puri" }] },
  { id: "1204", sku: "VG-SUS-61204", title: "Lower Arm & Tie Bar Set", subtitle: "Honda Civic EG/EK, Integra — set 4 pcs", brand: "Performance Suspension", category: "Suspensi", price: "Rp 1.450.000", badge: "READY", image: "/images/products/lowerarm.jpg", specs: [{ label: "Isi", value: "4 pcs per set" }, { label: "Lokasi", value: "Rak S-05 Permata Puri" }] },
  { id: "5112", sku: "VG-INT-55112", title: "Setir Racing 350mm + Boss Kit", subtitle: "Universal — Honda, Toyota, Daihatsu", brand: "Aftermarket", category: "Interior", price: "Rp 950.000", badge: "READY", image: "/images/products/setir.jpg", specs: [{ label: "Diameter", value: "350 mm" }, { label: "Lokasi", value: "Rak I-02 Permata Puri" }] },
  { id: "7341", sku: "VG-ENG-77341", title: "Cover Klep VTEC Honda (Blue)", subtitle: "Honda B16/B18 DOHC VTEC", brand: "Honda", category: "Mesin", price: "Rp 1.250.000", badge: "GENUINE", image: "/images/products/klep.jpg", specs: [{ label: "Material", value: "Aluminium" }, { label: "Lokasi", value: "Rak M-04 Permata Puri" }] },
]

function formatPrice(n: number) { return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n) }

export function useCatalog() {
  const q = ref("")
  const brand = ref("")
  const category = ref("")
  const pending = ref(false)
  const error = ref<string | null>(null)
  // seed synchronously so SSR & first paint have data; refresh from DB in background
  const products = ref<Product[]>(SEED)

  async function refresh() {
    pending.value = true
    error.value = null
    try {
      const res: any = await $fetch('/api/catalog', { params: { q: q.value || undefined, brand: brand.value || undefined, category: category.value || undefined } as any })
      const rows: any[] = res?.items ?? res ?? []
      if (rows.length) {
        products.value = rows.map((r: any) => ({
          id: r.sku.replace(/[^A-Za-z0-9]/g, '').slice(-4) || r.sku,
          sku: r.sku,
          title: r.title,
          subtitle: r.subtitle ?? '',
          brand: r.brand,
          category: r.category,
          price: r.b2bPrice ? formatPrice(Number(r.b2bPrice)) : (typeof r.price === 'string' ? r.price : formatPrice(Number(r.price))),
          compareAt: r.b2bPrice ? formatPrice(Number(r.priceOriginal ?? r.price)) : (r.compareAt ? formatPrice(Number(r.compareAt)) : undefined),
          badge: r.badge ?? undefined,
          image: r.image ?? undefined,
          specs: Array.isArray(r.specs) ? r.specs : (typeof r.specs === 'string' ? (()=>{try{const p=JSON.parse(r.specs as any); return Array.isArray(p)?p:[]}catch{return []}})() : []),
          b2bPrice: r.b2bPrice ? formatPrice(Number(r.b2bPrice)) : undefined,
          b2bTier: r.b2bTier,
          priceOriginal: r.priceOriginal ? formatPrice(Number(r.priceOriginal)) : undefined,
        }))
      }
    } catch (e: any) {
      error.value = e?.data?.message ?? e?.message ?? 'Gagal memuat katalog'
    } finally { pending.value = false }
  }

  const filtered = computed(() => {
    return products.value.filter(p => {
      if (q.value && ![p.sku, p.title, p.subtitle, p.brand].join(" ").toLowerCase().includes(q.value.toLowerCase())) return false
      if (brand.value && p.brand !== brand.value) return false
      if (category.value && p.category !== category.value) return false
      return true
    })
  })

  const brands = computed(() => [...new Set(SEED.map(s => s.brand))])
  const categories = computed(() => [...new Set(SEED.map(s => s.category))])

  if (import.meta.client) {
    // hydrate from API but never leave UI empty
    refresh()
    watch([q, brand, category], () => refresh())
  }

  return { q, brand, category, products, filtered, brands, categories, pending, error, refresh }
}
