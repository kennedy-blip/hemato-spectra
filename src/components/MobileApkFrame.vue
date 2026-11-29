<script setup>
defineProps({
  enabled: Boolean
});
</script>

<template>
  <div v-if="enabled" style="display: flex; justify-content: center; padding: 0.5rem 0 2rem;">
    <div style="width: 412px; max-width: 100%; border-radius: 42px; border: 8px solid #1e293b; background: var(--bg-primary); box-shadow: 0 30px 80px rgba(0,0,0,0.7), inset 0 0 0 2px rgba(255,255,255,0.12); overflow: hidden; position: relative;">
      <div style="height: 28px; background: rgba(0,0,0,0.55); display: flex; align-items: center; justify-content: space-between; padding: 0 1.2rem; font-size: 0.7rem; color: #cbd5e1;">
        <span>09:41</span>
        <div style="width: 72px; height: 14px; background: #000; border-radius: 999px;"></div>
        <span>5G • 98%</span>
      </div>
      <div style="max-height: 78vh; overflow-y: auto; padding: 0.75rem;">
        <slot />
      </div>
    </div>
  </div>
  <div v-else>
    <slot />
  </div>
</template>
