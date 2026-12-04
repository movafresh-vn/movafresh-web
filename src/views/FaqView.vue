<template>
  <div class="faq-page">
    <div class="wrap">
      <nav class="breadcrumb" :aria-label="t('legal.terms.breadcrumbAria')">
        <router-link to="/">{{ t('legal.terms.homeLink') }}</router-link>
        <span class="sep">›</span>
        <span>{{ t('legal.faq.breadcrumbCurrent') }}</span>
      </nav>

      <header class="faq-header">
        <span class="faq-badge">{{ t('legal.faq.badge') }}</span>
        <h1 class="faq-title">{{ t('legal.faq.h1') }}</h1>
        <p class="faq-lead">{{ t('legal.faq.lead') }}</p>

        <!-- Thanh tìm kiếm nhanh câu hỏi -->
        <div class="faq-search-box">
          <svg class="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            v-model="searchQuery"
            type="text"
            class="faq-search-input"
            :placeholder="t('legal.faq.searchPlaceholder')"
          />
          <button v-if="searchQuery" class="clear-search-btn" type="button" @click="searchQuery = ''">×</button>
        </div>
      </header>

      <!-- Thanh chọn nhóm chủ đề -->
      <div class="faq-category-nav" role="tablist">
        <button
          v-for="cat in faqGroups"
          :key="cat.id"
          type="button"
          class="faq-cat-btn"
          :class="{ active: activeGroup === cat.id }"
          role="tab"
          :aria-selected="activeGroup === cat.id"
          @click="activeGroup = cat.id"
        >
          <span class="cat-icon" aria-hidden="true"><component :is="cat.iconComp" :size="15" /></span>
          <span>{{ cat.title }}</span>
          <span class="cat-count num">{{ getFaqGroupCount(cat.id) }}</span>
        </button>
      </div>

      <!-- Danh sách câu hỏi Accordion -->
      <div class="faq-content-container">
        <div v-for="group in filteredGroups" :key="group.id" class="faq-group-block">
          <h2 class="group-title">
            <span class="g-icon" aria-hidden="true"><component :is="group.iconComp" :size="19" /></span>
            <span>{{ group.title }}</span>
          </h2>

          <div class="accordion-list">
            <div
              v-for="q in group.questions"
              :key="q.id"
              class="accordion-item"
              :class="{ open: isOpen(q.id) }"
            >
              <button
                type="button"
                class="accordion-trigger"
                :aria-expanded="isOpen(q.id)"
                @click="toggleItem(q.id)"
              >
                <span class="q-question-text">{{ q.q }}</span>
                <span class="q-toggle-icon" aria-hidden="true">
                  <Minus v-if="isOpen(q.id)" :size="18" />
                  <Plus v-else :size="18" />
                </span>
              </button>
              <div v-show="isOpen(q.id)" class="accordion-panel">
                <div class="panel-content"><p>{{ q.a }}</p></div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="!filteredGroups.length" class="empty-faq">
          <p>{{ t('legal.faq.emptyPre') }} "<b>{{ searchQuery }}</b>".</p>
          <button class="pl-btn" type="button" @click="searchQuery = ''; activeGroup = 'all'">{{ t('legal.faq.viewAllBtn') }}</button>
        </div>
      </div>

      <!-- Hộp hỗ trợ trực tiếp -->
      <section class="faq-support-card pl-card">
        <div class="support-left">
          <span class="support-avatar" aria-hidden="true"><ChefHat :size="30" :stroke-width="1.8" /></span>
          <div>
            <h3>{{ t('legal.faq.supportTitle') }}</h3>
            <p>{{ t('legal.faq.supportDesc') }}</p>
          </div>
        </div>
        <div class="support-actions">
          <a href="tel:19008899" class="pl-btn outline tel-btn" @click="openLink($event, 'tel:19008899')"><Phone :size="16" aria-hidden="true" /><span>{{ t('legal.faq.callBtn') }}</span></a>
          <a
            href="https://zalo.me"
            :target="inMiniApp ? undefined : '_blank'"
            :rel="inMiniApp ? undefined : 'noopener noreferrer'"
            class="pl-btn primary zalo-btn"
            @click="openLink($event, 'https://zalo.me')"
          >
            <MessageCircle :size="16" aria-hidden="true" />
            <span>{{ t('legal.faq.zaloBtn') }}</span>
          </a>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { ChefHat, ClipboardList, CreditCard, Leaf, MessageCircle, Minus, Phone, Plus, Truck } from 'lucide-vue-next';
import { useI18n } from '../shared/i18n';
import { isZaloMiniApp, openExternalUrl } from '../services/zaloMiniApp';

const { t } = useI18n();
const inMiniApp = isZaloMiniApp();
function openLink(event, url) {
  if (!inMiniApp) return;
  event.preventDefault();
  void openExternalUrl(url);
}

const searchQuery = ref('');
const activeGroup = ref('all');
const openItemIds = ref(new Set(['m1', 'c1', 'p1']));

const GROUP_ICONS = {
  all: ClipboardList,
  menu: ChefHat,
  food: Leaf,
  payment: CreditCard,
  delivery: Truck
};

const faqGroups = computed(() =>
  ['all', 'menu', 'food', 'payment', 'delivery'].map((id) => ({
    id,
    title: t(`legal.faq.groups.${id}`),
    iconComp: GROUP_ICONS[id]
  }))
);

const rawFaqs = computed(() => t('legal.faq.items') || []);

function getFaqGroupCount(groupId) {
  if (groupId === 'all') return rawFaqs.value.length;
  return rawFaqs.value.filter((f) => f.groupId === groupId).length;
}

const filteredGroups = computed(() => {
  let list = rawFaqs.value;

  if (activeGroup.value !== 'all') {
    list = list.filter((f) => f.groupId === activeGroup.value);
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim().toLowerCase();
    list = list.filter((f) => {
      return f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q);
    });
  }

  const groups = [];
  for (const g of faqGroups.value) {
    if (g.id === 'all') continue;
    const items = list.filter((f) => f.groupId === g.id);
    if (items.length) {
      groups.push({
        id: g.id,
        title: g.title,
        iconComp: g.iconComp,
        questions: items
      });
    }
  }
  return groups;
});

function isOpen(id) {
  return openItemIds.value.has(id);
}

function toggleItem(id) {
  if (openItemIds.value.has(id)) {
    openItemIds.value.delete(id);
  } else {
    openItemIds.value.add(id);
  }
}
</script>

<style scoped>
.faq-page {
  padding: 30px 0 80px;
  background: var(--bg);
  min-height: 85vh;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
  margin-bottom: 20px;
}
.breadcrumb a {
  color: var(--green-d);
  text-decoration: none;
  font-weight: 600;
}
.breadcrumb .sep {
  color: var(--line);
}

.faq-header {
  text-align: center;
  max-width: 740px;
  margin: 0 auto 30px;
}
.faq-badge {
  display: inline-block;
  font-size: var(--text-xs);
  font-weight: 800;
  color: var(--green-d);
  background: var(--green-soft);
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  letter-spacing: 0.06em;
  margin-bottom: 8px;
}
.faq-title {
  font-family: var(--font-display);
  font-variant-numeric: lining-nums;
  font-size: var(--text-display);
  font-weight: var(--fw-bold);
  letter-spacing: -0.015em;
  color: var(--ink);
  margin: 0 0 10px;
  line-height: 1.22;
}
.faq-lead {
  font-size: var(--text-base);
  color: var(--ink-muted);
  line-height: 1.55;
  margin: 0 0 20px;
}

/* Thanh tìm kiếm */
.faq-search-box {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 600px;
  height: 50px;
  padding: 0 16px;
  margin: 0 auto;
  border: 1.5px solid var(--line-strong);
  border-radius: var(--radius-pill);
  background: var(--white);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
  transition: all 0.2s ease;
}
.faq-search-box:focus-within {
  border-color: var(--green-d);
  box-shadow: 0 0 0 3px rgba(11, 156, 99, 0.15);
}
.search-icon {
  flex-shrink: 0;
  display: block;
  color: var(--ink-muted);
  pointer-events: none;
}
.faq-search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  font-size: var(--text-base);
  border: 0;
  background: transparent;
  outline: none;
}
.clear-search-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  background: none;
  border: none;
  font-size: var(--text-lg);
  color: var(--ink-muted);
  cursor: pointer;
  line-height: 1;
}

/* Category filter tabs */
.faq-category-nav {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 32px;
}
.faq-cat-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 8px 16px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--line-strong);
  background: var(--white);
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--ink);
  cursor: pointer;
  transition: all 0.15s ease;
}
.faq-cat-btn:hover {
  border-color: var(--faint);
}
.faq-cat-btn.active {
  background: var(--green-d);
  border-color: var(--green-d);
  color: var(--white);
}
.cat-count {
  font-size: 11px;
  background: rgba(0, 0, 0, 0.08);
  padding: 1px 6px;
  border-radius: 999px;
}
.faq-cat-btn.active .cat-count {
  background: rgba(255, 255, 255, 0.25);
  color: var(--white);
}

/* Accordion list */
.faq-content-container {
  max-width: 820px;
  margin: 0 auto 40px;
  display: grid;
  gap: 28px;
}
.group-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-display);
  font-size: clamp(19px, 2.6vw, 22px);
  font-weight: var(--fw-bold);
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: var(--green-d);
  margin: 0 0 12px;
}
.g-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}
.cat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.accordion-list {
  display: grid;
  gap: 10px;
}
.accordion-item {
  background: var(--white);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  transition: border-color 0.15s ease;
}
.accordion-item.open {
  border-color: var(--green);
}

.accordion-trigger {
  width: 100%;
  min-height: 56px;
  padding: 14px 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
}
.q-question-text {
  font-size: 15px;
  font-weight: 700;
  color: var(--ink);
  line-height: 1.4;
}
.q-toggle-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--green-d);
  flex-shrink: 0;
}

.accordion-panel {
  padding: 0 18px 16px;
  border-top: 1px dashed var(--line-2);
}
.panel-content {
  padding-top: 12px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--ink-2);
}
.panel-content p {
  margin: 0 0 6px;
}
.panel-content p:last-child {
  margin-bottom: 0;
}

.empty-faq {
  text-align: center;
  padding: 40px;
  color: var(--muted);
}

/* Support card */
.faq-support-card {
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
  background: var(--amber-soft);
  border-color: var(--red-line);
}
.support-left {
  display: flex;
  align-items: center;
  gap: 14px;
  max-width: 500px;
}
.support-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: var(--white);
  color: var(--green-d);
  border: 1px solid var(--amber-line);
  flex-shrink: 0;
}
.support-left h3 {
  font-family: var(--font);
  font-size: var(--text-md);
  font-weight: var(--fw-bold);
  color: var(--ink);
  margin: 0 0 4px;
}
.support-left p {
  font-size: var(--text-sm);
  color: var(--ink-muted);
  margin: 0;
  line-height: 1.45;
}
.support-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.tel-btn, .zalo-btn {
  text-decoration: none;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  font-weight: 700;
  font-size: 14px;
  padding: 8px 18px;
  border-radius: 999px;
}
.tel-btn :deep(svg),
.zalo-btn :deep(svg),
.cat-icon :deep(svg),
.g-icon :deep(svg) {
  display: block;
  flex-shrink: 0;
}
.zalo-btn {
  background: var(--pay-zalo);
  border-color: var(--pay-zalo);
  color: var(--text-on-primary);
}
</style>
