const hasText = value => typeof value === 'string' && value.trim() !== ''
const review = reason => ({ status: 'review', reason })

function indexById(records) {
  const index = new Map()
  for (const record of records) {
    if (!hasText(record.id) || index.has(record.id)) {
      throw new Error('Each record needs a unique, nonempty ID')
    }
    index.set(record.id, { ...record })
  }
  return index
}

// One synthetic CRM snapshot and a log of accepted calls per demo run.
export function createWorkflow({ contacts, opportunities }) {
  const people = indexById(contacts)
  const deals = [...indexById(opportunities).values()]
  const calls = new Map()

  // The caller's contact ID has already been resolved upstream.
  function recordCall({ callId, contactId, note }) {
    if (![callId, contactId, note].every(hasText)) return review('Incomplete call')

    const prior = calls.get(callId)
    if (prior) {
      if (prior.contactId !== contactId || prior.note !== note) {
        return review('Call ID reused with different details')
      }
      return { status: 'duplicate', callId }
    }

    if (!people.has(contactId)) return review('Unknown caller')
    const matches = deals.filter(deal =>
      deal.contactId === contactId && deal.status === 'open'
    )
    if (!matches.length) return review('No open opportunity')
    if (matches.length > 1) return review('Multiple open opportunities')

    const opportunityId = matches[0].id
    calls.set(callId, { contactId, opportunityId, note })
    return { status: 'saved', contactId, opportunityId }
  }

  // Prepare context for a human. Never guess which contact owns a shared inbox.
  function prepareFollowUp({ from, message }) {
    if (!hasText(from) || !hasText(message)) return review('Incomplete email')
    const sender = from.trim().toLowerCase()
    const matches = [...people.values()].filter(person =>
      hasText(person.email) && person.email.trim().toLowerCase() === sender
    )
    if (!matches.length) return review('Unknown sender')
    if (matches.length > 1) return review('Shared email address')

    const contactId = matches[0].id
    const notes = [...calls.values()]
      .filter(call => call.contactId === contactId)
      .map(call => call.note)
    if (!notes.length) return review('No call history')
    return { status: 'ready', contactId, message, notes }
  }

  return { recordCall, prepareFollowUp }
}
