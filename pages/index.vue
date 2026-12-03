<script setup lang="ts">
import type { FeaturedItem } from "~/components/organisms/FeaturedCatalog.vue"

definePageMeta({ layout: "default" })
useHead({ title: "Vems Garage — Suku Cadang Asli Semarang | Tanpa Kompromi" })

const cart = useCart()
const activeCategory = ref("all")
const FEATURED: FeaturedItem[] = [
  { sku: "VG-EXH-22108", title: "Knalpot Racing Stainless Free Flow", desc: "Universal 2 inci — Honda Brio, Jazz, Toyota Avanza. Stainless 304 anti karat.", price: "Rp 1.850.000", brandLabel: "CUSTOM FABRICATION", stockLabel: "TERSEDIA: 6 UNIT", img: "/images/products/knalpot.jpg", badge: "STAINLESS 304", specs: [{ k: "MATERIAL", v: "STAINLESS 304" }, { k: "LOKASI SMG", v: "RAK E-01 PERMATA PURI" }], category: "exhaust" },
  { sku: "VG-WHL-10418", title: "Velg Racing Putih 17 inci 5-Spoke", desc: "PCD 5x114.3 — Civic, CR-V, Innova. Ringan dan presisi.", price: "Rp 1.250.000", brandLabel: "RACING WHEELS", stockLabel: "TERSEDIA: 8 UNIT", img: "/images/products/velg.jpg", badge: "17 x 7.5J", specs: [{ k: "PCD", v: "5x114.3" }, { k: "LOKASI SMG", v: "RAK W-02 PERMATA PURI" }], category: "suspension" },
  { sku: "VG-ENG-33427", title: "Cam Gear Adjustable HKS", desc: "Honda B/D/H Series DOHC VTEC. Setelan timing presisi.", price: "Rp 2.750.000", brandLabel: "HKS GENUINE", stockLabel: "TERSEDIA: 3 UNIT", img: "/images/products/camgear.jpg", badge: "ADJUSTABLE", specs: [{ k: "ADJUSTABLE", v: "±10 DERAJAT" }, { k: "LOKASI SMG", v: "RAK M-03 PERMATA PURI" }], category: "engine" },
  { sku: "VG-SUS-61204", title: "Lower Arm & Tie Bar Set", desc: "Honda Civic EG/EK, Integra. Set lengkap 4 pcs.", price: "Rp 1.450.000", brandLabel: "PERFORMANCE SUSPENSION", stockLabel: "TERSEDIA: 5 SET", img: "/images/products/lowerarm.jpg", badge: "SET 4 PCS", specs: [{ k: "ISI", v: "4 PCS PER SET" }, { k: "LOKASI SMG", v: "RAK S-05 PERMATA PURI" }], category: "suspension" },
  { sku: "VG-INT-55112", title: "Setir Racing 350mm + Boss Kit", desc: "Universal — Honda, Toyota, Daihatsu. Boss kit termasuk.", price: "Rp 950.000", brandLabel: "AFTERMARKET", stockLabel: "TERSEDIA: 6 UNIT", img: "/images/products/setir.jpg", badge: "BOSS KIT", specs: [{ k: "DIAMETER", v: "350 MM" }, { k: "LOKASI SMG", v: "RAK I-02 PERMATA PURI" }], category: "interior" },
  { sku: "VG-ENG-77341", title: "Cover Klep VTEC Honda (Blue)", desc: "Honda B16/B18 DOHC VTEC. Aluminium, cat tahan panas.", price: "Rp 1.250.000", brandLabel: "HONDA GENUINE", stockLabel: "TERSEDIA: 4 UNIT", img: "/images/products/klep.jpg", badge: "ALUMINIUM", specs: [{ k: "MATERIAL", v: "ALUMINIUM" }, { k: "LOKASI SMG", v: "RAK M-04 PERMATA PURI" }], category: "engine" },
]

const visible = computed(() => activeCategory.value === "all" ? FEATURED : FEATURED.filter(f => f.category === activeCategory.value))

function onHeroSearch(q: string) {
  if (!q) return
  navigateTo({ path: "/katalog", query: { q } })
}
</script>

<template>
  <div class="-m-6">
    <TelemetryTicker />
    <HeroSukuCadang @search="onHeroSearch" />
    <TrustBanner />
    <FeaturedCatalog :items="visible" :active-category="activeCategory" @filter="activeCategory = $event" @add="cart.add($event.sku, $event.title, $event.price)" />
    <VinWorkshopSection />

    <!-- Toast -->
    <Transition enter-active-class="transition duration-200" enter-from-class="translate-y-4 opacity-0" leave-active-class="transition duration-200" leave-to-class="translate-y-4 opacity-0">
      <div v-if="cart.toast.value" class="fixed bottom-6 right-6 z-50 bg-black text-white border-4 border-white p-4 max-w-md flex items-start gap-3" style="box-shadow: 6px 6px 0 0 #ff5722">
        <Icon name="i-lucide-check-circle" class="size-7 text-[#ff5722] shrink-0" />
        <div class="flex-1">
          <div class="text-label-md uppercase font-bold">{{ cart.toast.value.title }}</div>
          <div class="text-body-sm uppercase text-white/70 mt-0.5">{{ cart.toast.value.body }}</div>
        </div>
        <button class="hover:text-[#ff5722]" @click="cart.hideToast()"><Icon name="i-lucide-x" class="size-4" /></button>
      </div>
    </Transition>
  </div>
</template>
