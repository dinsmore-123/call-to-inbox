import { createWorkflow } from './workflow.mjs'

// All addresses, identifiers, deals and messages are invented.
const { recordCall, prepareFollowUp } = createWorkflow({
  contacts: [
    { id: 'blue', email: 'blue@example.invalid' },
    { id: 'gold', email: 'shared@example.invalid' },
    { id: 'green', email: 'shared@example.invalid' }
  ],
  opportunities: [
    { id: 'deal-A', contactId: 'gold', status: 'open' },
    { id: 'deal-B', contactId: 'blue', status: 'open' }
  ]
})

const call = {
  callId: 'sample-call',
  contactId: 'blue',
  note: 'Booked Tuesday at 2 pm.'
}
const saved = recordCall(call)
console.log('Call      |', saved.status, 'for', saved.contactId, 'on', saved.opportunityId)
console.log('Retry     |', recordCall(call).status)

const email = prepareFollowUp({
  from: 'blue@example.invalid',
  message: 'Could we move that to Wednesday?'
})
console.log('Follow-up |', email.message)
console.log('Call note |', email.notes.join(' / '))

const shared = prepareFollowUp({
  from: 'shared@example.invalid',
  message: 'What time did we agree on?'
})
console.log('Review    |', shared.reason)
