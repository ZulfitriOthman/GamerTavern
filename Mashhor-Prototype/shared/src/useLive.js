// Context and hooks for live inspection updates; the provider is in live.jsx.
import { createContext, use, useEffect, useState } from 'react'

export const LiveContext = createContext(null)

/**
 * A number that changes whenever data on this page may be out of date: any
 * inspection change (or only `inspectionId`'s), an access change, or a
 * reconnect. Add it to a fetch effect's dependencies to refetch.
 * `last` is the event that caused the latest change.
 */
export function useLiveVersion(inspectionId) {
  const live = use(LiveContext)
  const [state, setState] = useState({ version: 0, last: null })
  const wanted = inspectionId == null ? null : Number(inspectionId)

  useEffect(() => {
    if (!live) return undefined
    return live.hub.subscribe((event) => {
      if (event.type === 'inspection' && wanted !== null && event.inspectionId !== wanted) return
      setState((s) => ({ version: s.version + 1, last: event }))
    })
  }, [live, wanted])

  return state
}

const LIVE_TEXT = {
  created: 'the Mashhor office created this inspection.',
  updated: 'the Mashhor office corrected or reassigned this inspection.',
  saved: 'the inspector saved a draft.',
  submitted: 'the inspector submitted a new revision.',
  returned: 'the client requested a re-check.',
  verified: 'the client verified it and forwarded it for approval.',
  signed: 'a sign-off was confirmed.',
  approved: 'the inspection was approved.',
}

/** What a live update means, in words (null for reconnects and access changes). */
export function liveText(event) {
  return event?.type === 'inspection' ? (LIVE_TEXT[event.action] ?? 'it changed.') : null
}

/** Connection state for a small indicator: 'connecting' | 'live' | 'offline'. */
export function useLiveStatus() {
  return use(LiveContext)?.status ?? 'offline'
}
