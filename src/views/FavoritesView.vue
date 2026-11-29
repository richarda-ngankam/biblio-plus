<script setup>
import { computed } from 'vue'
import { useLibraryStore } from '@/stores/library'
import BookGrid from '@/components/BookGrid.vue'

const library = useLibraryStore()
const favoriteBooks = computed(() => library.books.filter((book) => library.favoriteIds.includes(book.id)))
</script>

<template>
  <section class="container section-block">
    <h1>Mes favoris ({{ favoriteBooks.length }})</h1>
    <div v-if="favoriteBooks.length === 0" class="card empty-state">
      <p>Vous n’avez encore ajouté aucun livre à vos favoris sur cet appareil.</p>
      <RouterLink class="btn btn-primary" to="/catalogue">Parcourir le catalogue</RouterLink>
    </div>
    <BookGrid v-else :books="favoriteBooks" />
  </section>
</template>
