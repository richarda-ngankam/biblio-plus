<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import BookGrid from '@/components/BookGrid.vue'

const library = useLibraryStore()
const route = useRoute()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const availability = ref('')
const weeklyOnly = ref(false)
const selectedCategories = ref([])
const sort = ref('created-desc')
const page = ref(1)
const perPage = 9
const weeklyBookIds = computed(() => library.weeklySelection?.books?.map((book) => book.id) ?? [])
const mobileFiltersOpen = ref(false)
const filterPanel = ref(null)
const filterTrigger = ref(null)

function normalize(value) {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('fr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

const availabilityOptions = [
  { value: '', label: 'Tous les statuts' },
  { value: 'disponible', label: 'Disponible' },
  { value: 'reserve', label: 'Réservé' },
  { value: 'emprunte', label: 'Emprunté' },
  { value: 'indisponible', label: 'Indisponible' },
]

const categoryCounts = computed(() => {
  const counts = new Map()
  for (const book of library.books) {
    const category = String(book.category ?? '').trim()
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((first, second) => first.name.localeCompare(second.name, 'fr'))
})

watch(() => route.query.q, (value) => {
  query.value = typeof value === 'string' ? value : ''
  page.value = 1
})

function compareId(first, second, descending = true) {
  const firstId = Number(first.id)
  const secondId = Number(second.id)
  if (Number.isFinite(firstId) && Number.isFinite(secondId) && firstId !== secondId) {
    return descending ? secondId - firstId : firstId - secondId
  }
  const result = String(first.id ?? '').localeCompare(String(second.id ?? ''), 'fr', { numeric: true })
  return descending ? -result : result
}

const filteredBooks = computed(() => {
  const search = normalize(query.value)
  const matches = library.books.filter((book) => {
    const matchesText = !search || normalize(`${book.title} ${book.author}`).includes(search)
    const matchesState = !availability.value || normalize(book.state) === availability.value
    const matchesCategory = !selectedCategories.value.length || selectedCategories.value.includes(book.category)
    const matchesWeekly = !weeklyOnly.value || weeklyBookIds.value.includes(book.id)
    return matchesText && matchesState && matchesCategory && matchesWeekly
  })
  const hasBorrowCount = library.books.some((book) => book.borrow_count !== null && book.borrow_count !== undefined)
  const hasCreatedAt = library.books.some((book) => book.created_at !== null && book.created_at !== undefined)

  return matches.sort((first, second) => {
    if (sort.value === 'borrow-count') {
      if (!hasBorrowCount) return compareId(first, second)
      return (Number(second.borrow_count) || 0) - (Number(first.borrow_count) || 0) || compareId(first, second)
    }
    if (sort.value === 'created-desc') {
      if (!hasCreatedAt) return compareId(first, second)
      const firstDate = Date.parse(first.created_at ?? '') || 0
      const secondDate = Date.parse(second.created_at ?? '') || 0
      return secondDate - firstDate || compareId(first, second)
    }
    if (sort.value === 'year-desc') {
      return (Number(second.year) || 0) - (Number(first.year) || 0) || compareId(first, second)
    }
    return String(first.title ?? '').localeCompare(String(second.title ?? ''), 'fr', { sensitivity: 'base' }) || compareId(first, second, false)
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredBooks.value.length / perPage)))
const pageBooks = computed(() => filteredBooks.value.slice((page.value - 1) * perPage, page.value * perPage))
const pageNumbers = computed(() => Array.from({ length: totalPages.value }, (_, index) => index + 1))
const activeFilterCount = computed(() => (query.value.trim() ? 1 : 0) + (availability.value ? 1 : 0) + (weeklyOnly.value ? 1 : 0) + selectedCategories.value.length)
const selectedAvailabilityLabel = computed(() => availabilityOptions.find((option) => option.value === availability.value)?.label ?? '')

watch(
  [query, availability, weeklyOnly, () => selectedCategories.value.join('|'), sort],
  () => { page.value = 1 },
)

function resetFilters() {
  query.value = ''
  availability.value = ''
  weeklyOnly.value = false
  selectedCategories.value = []
  sort.value = 'created-desc'
  page.value = 1
}

function removeCategory(category) {
  selectedCategories.value = selectedCategories.value.filter((item) => item !== category)
}

async function openMobileFilters() {
  mobileFiltersOpen.value = true
  await nextTick()
  filterPanel.value?.querySelector('button, input, select')?.focus()
}

async function closeMobileFilters() {
  mobileFiltersOpen.value = false
  await nextTick()
  filterTrigger.value?.focus()
}

function handleFilterKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeMobileFilters()
    return
  }
  if (event.key !== 'Tab' || !mobileFiltersOpen.value || !filterPanel.value) return
  const focusable = [...filterPanel.value.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]')]
  if (!focusable.length) {
    event.preventDefault()
    filterPanel.value.focus()
    return
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && (document.activeElement === first || !filterPanel.value.contains(document.activeElement))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (document.activeElement === last || !filterPanel.value.contains(document.activeElement))) {
    event.preventDefault()
    first.focus()
  }
}
</script>

<template>
  <section class="container section-block catalog-page" aria-labelledby="catalog-title">
    <div class="catalog-heading">
      <div>
        <p class="catalog-eyebrow">Collections de la bibliothèque</p>
        <h1 id="catalog-title">Catalogue</h1>
      </div>
      <button
        ref="filterTrigger"
        class="btn btn-outline filter-trigger"
        type="button"
        aria-controls="catalog-filters"
        :aria-expanded="mobileFiltersOpen"
        @click="openMobileFilters"
      >
        <i class="fa-solid fa-sliders" aria-hidden="true"></i>
        Filtrer<span v-if="activeFilterCount"> ({{ activeFilterCount }})</span>
      </button>
    </div>

    <div class="catalog-layout">
      <aside
        id="catalog-filters"
        ref="filterPanel"
        class="catalog-filters"
        :class="{ 'is-open': mobileFiltersOpen }"
        :role="mobileFiltersOpen ? 'dialog' : undefined"
        :aria-modal="mobileFiltersOpen ? 'true' : undefined"
        aria-labelledby="filters-title"
        tabindex="-1"
        @keydown="handleFilterKeydown"
      >
        <div class="filter-panel-heading">
          <h2 id="filters-title">Filtres</h2>
          <button v-if="mobileFiltersOpen" class="filter-close" type="button" aria-label="Fermer les filtres" @click="closeMobileFilters">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>

        <div class="filter-group">
          <label class="form-label" for="catalog-search">Titre ou auteur</label>
          <input id="catalog-search" v-model="query" class="input" type="search" placeholder="Rechercher…" />
        </div>

        <div class="filter-group">
          <label class="form-label" for="catalog-availability">Disponibilité</label>
          <select id="catalog-availability" v-model="availability" class="select">
            <option v-for="option in availabilityOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>
        </div>

        <div class="filter-group">
          <label class="category-option" for="catalog-weekly-selection">
            <input id="catalog-weekly-selection" v-model="weeklyOnly" type="checkbox" />
            <span>Sélection de la semaine</span>
          </label>
        </div>

        <fieldset class="category-fieldset">
          <legend class="form-label">Catégorie</legend>
          <label v-for="(category, index) in categoryCounts" :key="category.name" class="category-option" :for="`category-${index}`">
            <input :id="`category-${index}`" v-model="selectedCategories" type="checkbox" :value="category.name" />
            <span>{{ category.name }}</span>
            <span class="category-count">{{ category.count }}</span>
          </label>
          <p v-if="!categoryCounts.length" class="book-meta">Aucune catégorie disponible.</p>
        </fieldset>

        <button class="btn btn-outline reset-filters" type="button" :disabled="activeFilterCount === 0 && sort === 'created-desc'" @click="resetFilters">
          Réinitialiser les filtres
        </button>
      </aside>
      <button v-if="mobileFiltersOpen" class="filter-backdrop" type="button" aria-label="Fermer les filtres" @click="closeMobileFilters"></button>

      <div class="catalog-results">
        <div class="results-toolbar">
          <p class="result-count" aria-live="polite" aria-atomic="true">
            <strong>{{ pageBooks.length }} livre{{ pageBooks.length > 1 ? 's' : '' }} sur {{ filteredBooks.length }}</strong>
          </p>
          <div class="sort-control">
            <label class="form-label" for="catalog-sort">Trier par</label>
            <select id="catalog-sort" v-model="sort" class="select">
              <option value="created-desc">Nouveautés</option>
              <option value="borrow-count">Plus empruntés récemment</option>
              <option value="year-desc">Année de publication (récents d'abord)</option>
              <option value="title-asc">Titre A → Z</option>
            </select>
          </div>
        </div>

        <div v-if="activeFilterCount" class="active-filters" aria-label="Filtres actifs">
          <span v-if="query.trim()" class="filter-chip">
            Recherche : {{ query.trim() }}
            <button type="button" :aria-label="`Retirer la recherche ${query.trim()}`" @click="query = ''"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          </span>
          <span v-if="availability" class="filter-chip">
            {{ selectedAvailabilityLabel }}
            <button type="button" :aria-label="`Retirer le filtre ${selectedAvailabilityLabel}`" @click="availability = ''"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          </span>
          <span v-if="weeklyOnly" class="filter-chip">
            Sélection de la semaine
            <button type="button" aria-label="Retirer le filtre Sélection de la semaine" @click="weeklyOnly = false"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          </span>
          <span v-for="category in selectedCategories" :key="category" class="filter-chip">
            {{ category }}
            <button type="button" :aria-label="`Retirer la catégorie ${category}`" @click="removeCategory(category)"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
          </span>
        </div>

        <p v-if="library.loadingBooks" class="book-meta" role="status">Chargement du catalogue…</p>
        <div v-else-if="pageBooks.length === 0" class="card empty-state">
          <p>{{ library.books.length ? 'Aucun résultat.' : 'Le catalogue ne contient encore aucun ouvrage.' }}</p>
          <button class="btn btn-outline" type="button" @click="resetFilters">Réinitialiser les filtres</button>
        </div>
        <BookGrid v-else :books="pageBooks" :weekly-ids="weeklyBookIds" />

        <nav v-if="filteredBooks.length > perPage" class="pagination" aria-label="Pagination du catalogue">
          <button class="btn btn-outline btn-sm" type="button" :disabled="page === 1" @click="page = Math.max(1, page - 1)">Précédent</button>
          <button
            v-for="number in pageNumbers"
            :key="number"
            class="btn btn-sm"
            :class="number === page ? 'btn-primary' : 'btn-outline'"
            type="button"
            :aria-label="`Page ${number}`"
            :aria-current="number === page ? 'page' : undefined"
            @click="page = number"
          >{{ number }}</button>
          <button class="btn btn-outline btn-sm" type="button" :disabled="page === totalPages" @click="page = Math.min(totalPages, page + 1)">Suivant</button>
        </nav>
      </div>
    </div>
  </section>
</template>

<style scoped>
.catalog-page {
  padding-top: var(--space-8);
}

.catalog-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.catalog-heading h1 {
  margin-bottom: 0;
}

.catalog-eyebrow {
  margin-bottom: var(--space-1);
  color: var(--text-muted);
  font-size: 0.88rem;
}

.filter-trigger {
  display: none;
}

.catalog-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  align-items: start;
  gap: var(--space-8);
}

.catalog-filters {
  position: sticky;
  top: 88px;
  max-height: calc(100vh - 104px);
  overflow-y: auto;
  padding: var(--space-5);
  border: 1px solid var(--border-color);
  border-radius: var(--radius);
  background: var(--bg-surface);
}

.filter-panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-4);
}

.filter-panel-heading h2 {
  margin: 0;
  font-family: var(--font-base);
  font-size: 1.08rem;
  font-weight: 500;
}

.filter-close {
  display: none;
}

.filter-group {
  margin-bottom: var(--space-5);
}

.category-fieldset {
  min-width: 0;
  margin: 0 0 var(--space-5);
  padding: 0;
  border: 0;
}

.category-fieldset legend {
  float: left;
  width: 100%;
}

.category-option {
  display: flex;
  min-height: 44px;
  align-items: center;
  gap: var(--space-2);
  clear: both;
  cursor: pointer;
}

.category-option input {
  width: 20px;
  height: 20px;
  accent-color: var(--green-deep);
}

.category-count {
  min-width: 28px;
  margin-left: auto;
  padding: 1px 7px;
  border: 1px solid var(--border-color);
  border-radius: 999px;
  color: var(--text-muted);
  font-size: 0.78rem;
  text-align: center;
}

.reset-filters {
  width: 100%;
}

.catalog-results {
  min-width: 0;
}

.results-toolbar {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.result-count {
  margin: 0;
  color: var(--text-main);
}

.sort-control {
  width: min(100%, 320px);
}

.sort-control .form-label {
  margin-bottom: var(--space-1);
}

.active-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-5);
}

.filter-chip {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: var(--space-2);
  padding: 3px 6px 3px 12px;
  border: 1px solid var(--border-color);
  border-radius: 999px;
  background: var(--green-pale);
  color: var(--text-main);
  font-size: 0.85rem;
}

.filter-chip button {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-main);
  cursor: pointer;
}

.filter-chip button:hover {
  background: var(--bg-surface);
}

@media (max-width: 1023px) {
  .catalog-layout {
    display: block;
  }

  .filter-trigger {
    display: inline-flex;
  }

  .catalog-filters:not(.is-open) {
    display: none;
  }

  .catalog-filters.is-open {
    position: fixed;
    inset: 0 auto 0 0;
    z-index: 201;
    display: block;
    width: min(88vw, 360px);
    max-height: 100dvh;
    overflow-y: auto;
    padding: var(--space-5);
    border-radius: 0;
  }

  .filter-close {
    display: grid;
    width: 44px;
    height: 44px;
    place-items: center;
    border: 1px solid var(--border-color);
    border-radius: 50%;
    background: var(--bg-surface);
    cursor: pointer;
  }

  .filter-backdrop {
    position: fixed;
    inset: 0;
    z-index: 200;
    border: 0;
    background: var(--overlay);
  }
}

@media (max-width: 639px) {
  .catalog-heading {
    align-items: start;
  }

  .results-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .sort-control {
    width: 100%;
  }
}
</style>
