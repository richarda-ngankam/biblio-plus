<script setup>
import { computed, ref } from 'vue'
import { events } from '@/data/events'

const type = ref('')
const month = ref('')
const types = computed(() => [...new Set(events.map((event) => event.type))])
const months = computed(() => [...new Set(events.map((event) => event.month))])
const filteredEvents = computed(() => events.filter((event) =>
  (!type.value || event.type === type.value) && (!month.value || event.month === month.value),
))
</script>

<template>
  <section class="container section-block">
    <h1>Agenda culturel &amp; Événements</h1>
    <div class="filters-bar">
      <div>
        <label class="form-label" for="event-type">Type d’événement</label>
        <select id="event-type" v-model="type" class="select">
          <option value="">Tous les types</option>
          <option v-for="item in types" :key="item" :value="item">{{ item }}</option>
        </select>
      </div>
      <div>
        <label class="form-label" for="event-month">Mois</label>
        <select id="event-month" v-model="month" class="select">
          <option value="">Tous les mois</option>
          <option v-for="item in months" :key="item" :value="item">{{ item }}</option>
        </select>
      </div>
    </div>
    <div class="events-grid">
      <article v-for="event in filteredEvents" :key="event.id" class="card event-card">
        <span class="event-tag">{{ event.type }}</span>
        <h3>{{ event.title }}</h3>
        <p class="book-meta"><i class="fa-solid fa-calendar-days" aria-hidden="true"></i> {{ event.date }} · <i
            class="fa-solid fa-clock" aria-hidden="true"></i> {{ event.time }}</p>
        <p class="book-meta"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> {{ event.location }}</p>
        <p>{{ event.description }}</p>
      </article>
    </div>
    <p class="events-note"></p>
  </section>
</template>

<style scoped>
.event-card {
  display: flex;
  flex-direction: column;
}

.event-card .event-tag {
  align-self: flex-start;
}

.events-note {
  margin: 18px 0 0;
  color: var(--text-muted);
  font-size: .82rem;
}
</style>
