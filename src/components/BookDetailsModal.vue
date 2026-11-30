<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  book: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
  reservationCode: { type: String, default: '' },
  reserving: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'toggle-favorite', 'reserve'])
const dialog = ref(null)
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

function close() {
  emit('close')
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !dialog.value) return
  const focusable = [...dialog.value.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]')]
  if (!focusable.length) {
    event.preventDefault()
    dialog.value.focus()
    return
  }
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

onMounted(() => {
  dialog.value?.querySelector('.modal-close')?.focus()
})

onBeforeUnmount(() => {
  dialog.value = null
})
</script>

<template>
  <div class="modal-backdrop" @click.self="close">
    <section ref="dialog" class="modal-dialog" role="dialog" aria-modal="true" :aria-label="book.title" tabindex="-1" @keydown="handleKeydown">
      <button class="modal-close" type="button" aria-label="Fermer la fenêtre" @click="close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      <div class="modal-book-layout">
        <div class="modal-book-cover">
          <img
            v-if="coverSource && !coverFailed"
            class="modal-book-cover-image"
            :src="coverSource"
            :alt="`Couverture de ${book.title}`"
            loading="eager"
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
        <div class="modal-book-details">
          <h2>{{ book.title }}</h2>
          <p class="book-meta"><strong>{{ book.author }}</strong><template v-if="book.year"> · Année : {{ book.year }}</template><template v-if="book.category"> · Catégorie : {{ book.category }}</template></p>
          <p><strong>Statut en rayon :</strong></p>
          <span class="status-pill" :class="status.className">
            <i :class="['fa-solid', status.icon]" aria-hidden="true"></i>
            {{ status.label }}
          </span>
          <h3>Résumé</h3>
          <p>{{ book.summary || 'Aucun résumé n’est disponible pour cet ouvrage.' }}</p>
          <div class="modal-actions">
            <button
              class="btn btn-secondary"
              type="button"
              :disabled="book.state !== 'disponible' || reserving || !!reservationCode"
              @click="emit('reserve')"
            ><i class="fa-solid fa-bookmark" aria-hidden="true"></i>{{ reserving ? 'Réservation…' : 'Réserver l’exemplaire' }}</button>
            <button
              class="fav-btn"
              type="button"
              :aria-pressed="favorite"
              :aria-label="favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'"
              @click="emit('toggle-favorite', book.id)"
            ><i :class="['fa-heart', favorite ? 'fa-solid' : 'fa-regular']" aria-hidden="true"></i></button>
          </div>
          <p v-if="reservationCode" class="modal-message" role="status">
            Réservation confirmée. Votre numéro de ticket est <strong>{{ reservationCode }}</strong>.
          </p>
          <p v-else-if="book.state !== 'disponible'" class="book-meta">Cet exemplaire n’est pas disponible à la réservation.</p>
        </div>
      </div>
    </section>
  </div>
</template>
