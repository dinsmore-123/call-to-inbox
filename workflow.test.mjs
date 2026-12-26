import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorkflow } from './workflow.mjs'

const contacts = [
  { id: 'a', email: 'a@example.invalid' },
  { id: 'b', email: 'b@example.invalid' }
]
const deals = [
  { id: 'first', contactId: 'b', status: 'open' },
  { id: 'old', contactId: 'a', status: 'closed' },
  { id: 'current', contactId: 'a', status: 'open' }
]
const call = { callId: 'one', contactId: 'a', note: 'Tuesday at 2 pm.' }
const email = { from: ' A@example.invalid ', message: 'Can we reschedule?' }
const setup = (opportunities = deals) => createWorkflow({ contacts, opportunities })

test('picks the caller’s open deal regardless of search order', () => {
  for (const order of [deals, [...deals].reverse()]) {
    assert.deepEqual(setup(order).recordCall(call), {
      status: 'saved', contactId: 'a', opportunityId: 'current'
    })
  }
})

test('a retried call contributes just one note', () => {
  const flow = setup()
  flow.recordCall(call)
  assert.equal(flow.recordCall({ ...call }).status, 'duplicate')
  assert.deepEqual(flow.prepareFollowUp(email).notes, [call.note])
})

test('a conflicting call ID cannot overwrite or transfer the original note', () => {
  const flow = setup()
  flow.recordCall(call)
  for (const change of [{ contactId: 'b' }, { note: 'Different time' }]) {
    assert.equal(flow.recordCall({ ...call, ...change }).status, 'review')
  }
  assert.deepEqual(flow.prepareFollowUp(email).notes, [call.note])
  assert.deepEqual(flow.prepareFollowUp({ ...email, from: contacts[1].email }),
    { status: 'review', reason: 'No call history' })
})

test('a follow-up gets only its own contact’s notes in arrival order', () => {
  const flow = setup()
  flow.recordCall(call)
  flow.recordCall({ callId: 'two', contactId: 'b', note: 'Unrelated call' })
  flow.recordCall({ ...call, callId: 'three', note: 'Requested directions.' })
  assert.deepEqual(flow.prepareFollowUp(email), {
    status: 'ready', contactId: 'a', message: email.message,
    notes: [call.note, 'Requested directions.']
  })
})

test('zero or multiple open matches leave no call history', () => {
  const extra = { id: 'other', contactId: 'a', status: 'open' }
  for (const options of [deals.slice(0, 2), [...deals, extra]]) {
    const flow = setup(options)
    assert.equal(flow.recordCall(call).status, 'review')
    assert.deepEqual(flow.prepareFollowUp(email), { status: 'review', reason: 'No call history' })
  }
})

test('a shared address reveals no notes even when one contact has history', () => {
  const flow = createWorkflow({
    contacts: [contacts[0], { id: 'b', email: 'A@example.invalid' }],
    opportunities: deals
  })
  flow.recordCall(call)
  assert.deepEqual(flow.prepareFollowUp(email), { status: 'review', reason: 'Shared email address' })
})

test('missing fields and unknown contacts go to review without consuming the ID', () => {
  const flow = setup()
  for (const change of [{ contactId: 'unknown' }, { note: ' ' }, { callId: null }]) {
    assert.equal(flow.recordCall({ ...call, ...change }).status, 'review')
  }
  assert.equal(flow.recordCall(call).status, 'saved')
  for (const from of [undefined, ' ', 'nobody@example.invalid']) {
    const result = flow.prepareFollowUp({ ...email, from })
    assert.equal(result.status, 'review')
    assert.equal('notes' in result, false)
  }
})

test('rejects duplicate CRM identifiers before processing any calls', () => {
  assert.throws(() => setup([...deals, deals[0]]), /unique/)
  assert.throws(() => createWorkflow({ contacts: [...contacts, contacts[0]], opportunities: deals }), /unique/)
})
