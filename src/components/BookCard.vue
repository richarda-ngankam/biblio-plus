<script setup>
import { computed } from 'vue'

const props = defineProps({
  book: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
})

const emit = defineEmits(['open', 'toggle-favorite'])
const coverColors = ['#e8f3ed', '#fde9de', '#d9e8f5', '#e5e0f7', '#fef3c7', '#f3e8d9']
const coverColor = coverColors[Math.abs(Number(props.book.id) || 0) % coverColors.length]

const statusLabels = {
  disponible: { className: 'status-disponible', icon: 'fa-circle-check', label: 'Disponible' },
  emprunte: { className: 'status-emprunte', icon: 'fa-hourglass-half', label: 'Emprunté' },
  reserve: { className: 'status-reserve', icon: 'fa-bookmark', label: 'Réservé' },
  indisponible: { className: 'status-indisponible', icon: 'fa-circle-xmark', label: 'Indisponible' },
}
const status = computed(() => statusLabels[props.book.state] || statusLabels.indisponible)
</script>

<template>
  <article class="book-card">
    <button class="book-cover" type="button" :style="{ backgroundColor: coverColor }" @click="emit('open', book)">
      <span class="book-cover-cat">{{ book.category || 'Livre' }}<template v-if="book.year"> · {{ book.year }}</template></span>
      <span class="book-cover-title">{{ book.title }}</span>
      <span class="book-cover-author">{{ book.author }}</span>
    </button>
    <div class="book-body">
      <button class="book-title-btn" type="button" @click="emit('open', book)">{{ book.title }}</button>
      <div class="book-meta">{{ book.author }}<template v-if="book.year"> · {{ book.year }}</template></div>
      <div class="book-footer">
        <span class="status-pill" :class="status.className">
          <i :class="['fa-solid', status.icon]" aria-hidden="true"></i>
          {{ status.label }}
        </span>
        <button
          class="fav-btn"
          type="button"
          :aria-pressed="favorite"
          :aria-label="`${favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} : ${book.title}`"
          @click="emit('toggle-favorite', book.id)"
        ><i :class="['fa-heart', favorite ? 'fa-solid' : 'fa-regular']" aria-hidden="true"></i></button>
      </div>
    </div>
  </article>
</template>
