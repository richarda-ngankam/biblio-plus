const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function respond(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

globalThis.Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return respond({ error: 'Méthode non autorisée.' }, 405)

  let body
  try {
    body = await request.json()
  } catch {
    return respond({ error: 'Le formulaire est invalide.' }, 400)
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return respond({ error: 'Le formulaire est invalide.' }, 400)
  }

  if (typeof body.website === 'string' && body.website.trim()) {
    return respond({ ok: true })
  }

  const { name, email, subject, message } = body
  const subjects = [
    'Emprunt ou réservation',
    'Suggestion d’achat',
    'Visite de groupe',
    'Autre demande',
  ]

  if (
    typeof name !== 'string'
    || name.trim().length < 2
    || name.length > 100
    || typeof email !== 'string'
    || email.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !subjects.includes(subject)
    || typeof message !== 'string'
    || message.trim().length < 10
    || message.length > 4000
  ) {
    return respond({ error: 'Certains champs du formulaire sont invalides.' }, 400)
  }

  const apiKey = globalThis.Deno.env.get('RESEND_API_KEY')
  const contactEmail = globalThis.Deno.env.get('CONTACT_EMAIL')
  const contactFrom = globalThis.Deno.env.get('CONTACT_FROM')

  if (!apiKey || !contactEmail || !contactFrom) {
    console.error('Contact email configuration is incomplete.')
    return respond({ error: 'Le service de contact n’est pas configuré.' }, 500)
  }

  let response
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: contactFrom,
        to: [contactEmail],
        reply_to: email.trim(),
        subject: `Message Biblio+ — ${subject}`,
        text: `Nom : ${name.trim()}\nE-mail : ${email.trim()}\nSujet : ${subject}\n\n${message.trim()}`,
      }),
    })
  } catch {
    console.error('Unable to reach the email delivery service.')
    return respond({ error: 'Le service d’envoi est momentanément indisponible.' }, 502)
  }

  if (!response.ok) {
    console.error('Email delivery service rejected the contact message:', response.status)
    return respond({ error: 'Le message n’a pas pu être envoyé.' }, 502)
  }

  return respond({ ok: true })
})
