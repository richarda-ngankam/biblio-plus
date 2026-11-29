<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import BookCard from '@/components/BookCard.vue'
import BookDetailsModal from '@/components/BookDetailsModal.vue'

defineProps({
  books: { type: Array, required: true },
})

const library = useLibraryStore()
const route = useRoute()
const router = useRouter()
const selectedBook = ref(null)
const reservationCode = ref('')
const reserving = ref(false)

function openBook(book) {
  selectedBook.value = book
  reservationCode.value = ''
}

function closeBook() {
  selectedBook.value = null
  reservationCode.value = ''
}

async function toggleFavorite(bookId) {
  if (!library.user) {
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  try {
    await library.toggleFavorite(bookId)
  } catch {
    // Le store expose l’erreur de base de données dans la notification de l’application.
  }
}

async function reserveBook() {
  if (!library.user) {
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  reserving.value = true
  try {
    reservationCode.value = await library.reserveBook(selectedBook.value.id)
    selectedBook.value = library.books.find((book) => book.id === selectedBook.value.id) ?? selectedBook.value
  } catch {
    // Le store expose l’erreur de base de données dans la notification de l’application.
  } finally {
    reserving.value = false
  }
}
</script>

<template>
  <div class="book-grid">
    <BookCard
      v-for="book in books"
      :key="book.id"
      :book="book"
      :favorite="library.favoriteIds.includes(book.id)"
      @open="openBook"
      @toggle-favorite="toggleFavorite"
    />
  </div>
  <BookDetailsModal
    v-if="selectedBook"
    :book="selectedBook"
    :favorite="library.favoriteIds.includes(selectedBook.id)"
    :reservation-code="reservationCode"
    :reserving="reserving"
    @close="closeBook"
    @toggle-favorite="toggleFavorite"
    @reserve="reserveBook"
  />
</template>
