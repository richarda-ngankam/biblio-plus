<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import BookGrid from '@/components/BookGrid.vue'

const library = useLibraryStore()
const route = useRoute()
const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const category = ref('')
const onlyAvailable = ref(false)
const sort = ref('title-asc')
const page = ref(1)
const perPage = 8

watch(() => route.query.q, (value) => {
  query.value = typeof value === 'string' ? value : ''
  page.value = 1
})

const categories = computed(() => [...new Set(library.books.map((book) => book.category).filter(Boolean))].sort())
const filteredBooks = computed(() => {
  const search = query.value.trim().toLocaleLowerCase('fr')
  const result = library.books.filter((book) => {
    const matchesText = !search || `${book.title} ${book.author}`.toLocaleLowerCase('fr').includes(search)
    return matchesText && (!category.value || book.category === category.value) &&
      (!onlyAvailable.value || book.state === 'disponible')
  })

  return result.sort((first, second) => {
    if (sort.value === 'title-desc') return second.title.localeCompare(first.title, 'fr')
    if (sort.value === 'year-desc') return (second.year ?? 0) - (first.year ?? 0)
    if (sort.value === 'year-asc') return (first.year ?? 0) - (second.year ?? 0)
    return first.title.localeCompare(second.title, 'fr')
  })
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredBooks.value.length / perPage)))
const pageBooks = computed(() => filteredBooks.value.slice((page.value - 1) * perPage, page.value * perPage))

watch([query, category, onlyAvailable, sort], () => { page.value = 1 })
</script>

<template>
  <section class="container section-block">
    <h1>Catalogue de la bibliothèque</h1>
    <div class="filters-bar">
      <div>
        <label class="form-label" for="catalog-search">Rechercher un livre</label>
        <input id="catalog-search" v-model="query" class="input" type="search" placeholder="Titre, auteur…" />
      </div>
      <div>
        <label class="form-label" for="catalog-category">Catégorie</label>
        <select id="catalog-category" v-model="category" class="select">
          <option value="">Toutes les catégories</option>
          <option v-for="item in categories" :key="item" :value="item">{{ item }}</option>
        </select>
      </div>
      <div>
        <label class="form-label" for="catalog-sort">Trier par</label>
        <select id="catalog-sort" v-model="sort" class="select">
          <option value="title-asc">Titre (A → Z)</option>
          <option value="title-desc">Titre (Z → A)</option>
          <option value="year-desc">Année (plus récent)</option>
          <option value="year-asc">Année (plus ancien)</option>
        </select>
      </div>
      <label class="checkbox-label">
        <input v-model="onlyAvailable" type="checkbox" />
        <span>Disponibles seulement</span>
      </label>
    </div>

    <p class="book-meta" aria-live="polite">{{ filteredBooks.length }} ouvrage(s) trouvé(s)</p>
    <p v-if="library.loadingBooks" role="status">Chargement du catalogue…</p>
    <div v-else-if="pageBooks.length === 0" class="card empty-state">
      <p>{{ library.books.length ? 'Aucun résultat.' : 'Le catalogue Supabase ne contient encore aucun ouvrage.' }}</p>
    </div>
    <BookGrid v-else :books="pageBooks" />

    <nav v-if="totalPages > 1" class="pagination" aria-label="Pagination du catalogue">
      <button
        v-for="number in totalPages"
        :key="number"
        class="btn btn-sm"
        :class="number === page ? 'btn-primary' : 'btn-outline'"
        type="button"
        :aria-current="number === page ? 'page' : undefined"
        @click="page = number"
      >{{ number }}</button>
    </nav>
  </section>
</template>
