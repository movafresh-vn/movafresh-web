<template>
  <section>
    <h1>Doanh thu &amp; dòng tiền</h1>
    <div class="ops-subnav ops-noprint" role="tablist" aria-label="Doanh thu và dòng tiền">
      <button class="ops-subtab" :class="{ active: section === 'doanh-thu' }" type="button" data-testid="fin-section-doanh-thu" @click="section = 'doanh-thu'">Doanh thu &amp; hóa đơn</button>
      <button class="ops-subtab" :class="{ active: section === 'dong-tien' }" type="button" data-testid="fin-section-dong-tien" @click="section = 'dong-tien'">Dòng tiền 30 ngày</button>
    </div>
    <RevenueView v-if="section === 'doanh-thu'" />
    <CashflowView v-else />
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import RevenueView from './RevenueView.vue';
import CashflowView from './CashflowView.vue';

// Gộp báo cáo doanh thu và dòng tiền; route cũ /tai-chinh/dong-tien
// chuyển tới ?section=dong-tien.
const route = useRoute();
const section = ref(route.query.section === 'dong-tien' ? 'dong-tien' : 'doanh-thu');
</script>
