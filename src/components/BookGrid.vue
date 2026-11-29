<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLibraryStore } from '@/stores/library'
import BookCard from '@/components/BookCard.vue'
import BookDetailsModal from '@/components/BookDetailsModal.vue'

const props = defineProps({
  books: { type: Array, required: true },
  weeklyIds: { type: Array, default: () => [] },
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
  try {
    await library.toggleFavorite(bookId)
  } catch {
    // Le store expose l’erreur dans la notification de l’application.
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
    // Le store expose l’erreur dans la notification de l’application.
  } finally {
    reserving.value = false
  }
}
</script>

<template>
  <ul class="book-grid" role="list">
    <li v-for="(book, index) in props.books" :key="book.id" class="book-grid-item">
      <BookCard
        :weekly="props.weeklyIds.includes(book.id)"
        :eager="index < 3"
        :book="book"
        :favorite="library.favoriteIds.includes(book.id)"
        @open="openBook"
        @toggle-favorite="toggleFavorite"
      />
    </li>
  </ul>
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
