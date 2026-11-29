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
    <div v-if="!library.user" class="card empty-state">
      <p>Connectez-vous pour retrouver et synchroniser vos favoris.</p>
      <RouterLink class="btn btn-primary" to="/connexion">Se connecter</RouterLink>
    </div>
    <div v-else-if="favoriteBooks.length === 0" class="card empty-state">
      <p>Vous n’avez encore ajouté aucun livre à vos favoris.</p>
      <RouterLink class="btn btn-primary" to="/catalogue">Parcourir le catalogue</RouterLink>
    </div>
    <BookGrid v-else :books="favoriteBooks" />
  </section>
</template>
