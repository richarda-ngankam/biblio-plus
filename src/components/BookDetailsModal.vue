<script setup>
defineProps({
  book: { type: Object, required: true },
  favorite: { type: Boolean, default: false },
  reservationCode: { type: String, default: '' },
  reserving: { type: Boolean, default: false },
})

defineEmits(['close', 'toggle-favorite', 'reserve'])
</script>

<template>
  <div class="modal-backdrop" @click.self="$emit('close')">
    <section class="modal-dialog" role="dialog" aria-modal="true" :aria-label="book.title">
      <button class="modal-close" type="button" aria-label="Fermer la fenêtre" @click="$emit('close')"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
      <div class="modal-book-layout">
        <div class="modal-book-cover" :style="{ backgroundColor: '#e8f3ed' }">
          <span class="book-cover-cat">{{ book.category || 'Livre' }}</span>
          <h2>{{ book.title }}</h2>
          <p><strong>{{ book.author }}</strong><template v-if="book.year"> · {{ book.year }}</template></p>
        </div>
        <div class="modal-book-details">
          <h2>{{ book.title }}</h2>
          <p class="book-meta"><strong>{{ book.author }}</strong><template v-if="book.year"> · Année : {{ book.year }}</template><template v-if="book.category"> · Catégorie : {{ book.category }}</template></p>
          <p><strong>Statut en rayon :</strong> {{ book.state }}</p>
          <h3>Résumé</h3>
          <p>{{ book.summary || 'Aucun résumé n’est disponible pour cet ouvrage.' }}</p>
          <div class="modal-actions">
            <button
              class="btn btn-secondary"
              type="button"
              :disabled="book.state !== 'disponible' || reserving || !!reservationCode"
              @click="$emit('reserve')"
            ><i class="fa-solid fa-bookmark" aria-hidden="true"></i>{{ reserving ? 'Réservation…' : 'Réserver l’exemplaire' }}</button>
            <button
              class="fav-btn"
              type="button"
              :aria-pressed="favorite"
              :aria-label="favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'"
              @click="$emit('toggle-favorite', book.id)"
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
