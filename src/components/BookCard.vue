<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  book: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
  weekly: { type: Boolean, default: false },
  eager: { type: Boolean, default: false },
})

const emit = defineEmits(['open', 'toggle-favorite'])
const coverFailed = ref(false)
const coverTones = ['sage', 'clay', 'ink', 'oat']
const coverTone = computed(() => coverTones[Math.abs(Number(props.book.id) || 0) % coverTones.length])
const coverSource = computed(() => {
  const cover = props.book.cover
  if (!cover) return ''
  return cover.startsWith('/') || /^https?:\/\//i.test(cover) ? cover : `/covers/${cover}`
})

watch(coverSource, () => { coverFailed.value = false })

function normalizeState(value) {
  return String(value ?? '')
    .trim()
    .toLocaleLowerCase('fr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

const statusLabels = {
  disponible: { className: 'status-disponible', icon: 'fa-circle-check', label: 'Disponible' },
  reserve: { className: 'status-reserve', icon: 'fa-bookmark', label: 'Réservé' },
  emprunte: { className: 'status-emprunte', icon: 'fa-book-open', label: 'Emprunté' },
  indisponible: { className: 'status-indisponible', icon: 'fa-circle-xmark', label: 'Indisponible' },
}
const status = computed(() => statusLabels[normalizeState(props.book.state)] || statusLabels.indisponible)
</script>

<template>
  <article class="book-card" :data-weekly="weekly ? 'true' : undefined">
    <div class="book-cover-frame">
      <span v-if="weekly" class="weekly-bookmark" aria-hidden="true"></span>
      <img
        v-if="coverSource && !coverFailed"
        class="book-cover-image"
        :src="coverSource"
        :alt="`Couverture de ${book.title}`"
        :loading="eager ? 'eager' : 'lazy'"
        decoding="async"
        width="400"
        height="600"
        @error="coverFailed = true"
      />
      <div v-else class="book-cover-fallback" :class="`cover-tone-${coverTone}`" aria-hidden="true">
        <span class="book-cover-title">{{ book.title }}</span>
        <span class="book-cover-author">{{ book.author }}</span>
      </div>
    </div>
    <div class="book-body">
      <button class="book-title-btn" type="button" @click="emit('open', book)">{{ book.title }}</button>
      <p class="book-meta">{{ book.author }}</p>
      <span v-if="weekly" class="weekly-book-label">Cette semaine</span>
      <span class="book-category">{{ book.category || 'Livre' }}</span>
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

<style scoped>
.weekly-bookmark {
  position: absolute;
  top: 0;
  right: 14px;
  z-index: 1;
  width: 20px;
  height: 30px;
  background: var(--peach);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%);
}

.weekly-book-label {
  display: inline-flex;
  width: fit-content;
  min-height: 28px;
  align-items: center;
  padding: 3px 9px;
  border: 1px solid var(--peach);
  border-radius: 999px;
  background: var(--peach);
  color: #23332c;
  font-size: 0.78rem;
  line-height: 1.3;
}
</style>
