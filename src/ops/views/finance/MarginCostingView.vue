<template>
  <section>
    <h1>Giá vốn &amp; margin</h1>
    <div class="ops-subnav ops-noprint" role="tablist" aria-label="Giá vốn và margin">
      <button class="ops-subtab" :class="{ active: section === 'gia-von' }" type="button" data-testid="fin-section-gia-von" @click="section = 'gia-von'">Giá vốn &amp; margin theo thùng</button>
      <button v-if="canCosting" class="ops-subtab" :class="{ active: section === 'gia-von-mon' }" type="button" data-testid="fin-section-gia-von-mon" @click="section = 'gia-von-mon'">Giá vốn món</button>
    </div>
    <p v-if="!canCosting" class="ops-muted">Giá vốn món chỉ hiện với tài khoản có quyền xem giá vốn món.</p>
    <MarginView v-if="section === 'gia-von'" />
    <CostingView v-else-if="canCosting" />
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import MarginView from './MarginView.vue';
import CostingView from './CostingView.vue';
import { can } from '../../session';

// Gộp giá vốn theo thùng và giá vốn món; route cũ /tai-chinh/gia-von-mon
// chuyển tới ?section=gia-von-mon, quyền costing vẫn được giữ.
const route = useRoute();
const canCosting = computed(() => can('costing'));
const section = ref(route.query.section === 'gia-von-mon' && can('costing') ? 'gia-von-mon' : 'gia-von');
</script>
