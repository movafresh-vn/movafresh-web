<template>
  <section>
    <h1>Thu tiền, đối soát &amp; PayOS</h1>
    <div class="ops-subnav ops-noprint" role="tablist" aria-label="Thu tiền và PayOS">
      <button class="ops-subtab" :class="{ active: section === 'thu-tien' }" type="button" data-testid="fin-section-thu-tien" @click="section = 'thu-tien'">Thu tiền &amp; đối soát</button>
      <button class="ops-subtab" :class="{ active: section === 'payos' }" type="button" data-testid="fin-section-payos" @click="section = 'payos'">PayOS &amp; dòng tiền float</button>
    </div>
    <ReconcileView v-if="section === 'thu-tien'" />
    <PayosFintechView v-else />
  </section>
</template>

<script setup>
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import ReconcileView from './ReconcileView.vue';
import PayosFintechView from './PayosFintechView.vue';

// Gộp hai màn đối soát trùng nhau; route cũ /tai-chinh/payos chuyển tới
// ?section=payos. Chỉ dựng mục đang xem để không gọi API hai lần.
const route = useRoute();
const section = ref(route.query.section === 'payos' ? 'payos' : 'thu-tien');
</script>
