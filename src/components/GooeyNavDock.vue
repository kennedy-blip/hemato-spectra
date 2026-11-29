<script setup>
defineProps({
  activeModule: Number
});
defineEmits(['select']);

const modules = [
  { id: 0, short: 'Hb & CBC', title: 'Conjunctival Hb & Mentzer/RPI' },
  { id: 1, short: 'Hepcidin', title: 'Hepcidin Q48H & Ganzoni' },
  { id: 2, short: 'vPPG & DVT', title: 'Venous vPPG T90 & Wells DVT' },
  { id: 3, short: 'Warfarin RK4', title: 'CYP2C9/VKORC1 INR & DOAC' },
  { id: 4, short: 'Bruit & J-Code', title: 'Vascular Bruit, ANC & Quote Auditor' }
];
</script>

<template>
  <nav class="no-print" style="margin-bottom: 1rem; position: relative;">
    <svg width="0" height="0" style="position: absolute;">
      <defs>
        <filter id="hemato-gooey-dock">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>

    <div
      class="hemato-glass-deck"
      style="padding: 0.45rem; display: flex; flex-wrap: wrap; gap: 0.4rem; justify-content: center; filter: url(#hemato-gooey-dock);"
    >
      <button
        v-for="m in modules"
        :key="m.id"
        @click="$emit('select', m.id)"
        class="hemato-btn"
        :style="{
          background: activeModule === m.id ? 'linear-gradient(135deg, #f43f5e, #06b6d4)' : 'rgba(255,255,255,0.06)',
          color: activeModule === m.id ? '#ffffff' : 'var(--text-primary)',
          borderColor: activeModule === m.id ? 'rgba(255,255,255,0.4)' : 'transparent',
          transform: activeModule === m.id ? 'scale(1.03)' : 'scale(1)'
        }"
        :title="m.title"
      >
        {{ m.short }}
      </button>
    </div>
  </nav>
</template>
