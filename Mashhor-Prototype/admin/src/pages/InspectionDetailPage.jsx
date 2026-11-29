// Derived from Listing-Sample/Mashoor/admin/src/pages/InspectionDetailPage.jsx;
// the prototype follows live updates and uses the Portal's layout (journey
// strip, folding side cards).
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { vehicleTitle } from '@mashoor/shared/inspection'
import { Icon } from '@mashoor/shared/Icon'
import { ChecklistForm } from '@mashoor/shared/ChecklistForm'
import { EventTimeline, InspectionStatusBadge, RevisionHistory, SignoffPanel, SummarySection } from '@mashoor/shared/InspectionView'
import { Alert, EmptyState, Field, Loading, PageHeader } from '@mashoor/shared/ui'
import { diagramUrl } from '@legacy-admin/diagramUrl.js'
import { liveText, useLiveVersion } from '@prototype/useLive.js'
import { JourneyStrip } from '@prototype/JourneyStrip.jsx'
import { Fold } from '@prototype/Fold.jsx'
import { api } from '../api.js'

// The office has no turn in the workflow, so every journey step reads as someone else's.
const OFFICE_VIEWER = {}

// Compared with the saved values, not "was anything typed", so undoing an edit clears the unsaved state.
function differsFromSaved(form, inspection) {
  const value = (name) => String(new FormData(form).get(name) ?? '')
  return (
    value('inspectorId') !== String(inspection.inspector.id) ||
    value('vehiclePlate') !== (inspection.vehicle.plate ?? '') ||
    value('vehicleRegistrationNo') !== (inspection.vehicle.registrationNo ?? '') ||
    value('modRegistrationNo') !== (inspection.vehicle.modRegistrationNo ?? '')
  )
}

const EDITABLE = ['assigned', 'draft', 'returned']

// Staff view: read-only workflow state, plus reassignment / identifier
// corrections while the checklist is still with the inspector.
export default function InspectionDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [heldNote, setHeldNote] = useState(null)
  const reload = () => {
    setDirty(false)
    setHeldNote(null)
    setReloadKey((k) => k + 1)
  }

  // A change made elsewhere (Socket.IO /mashoor) reloads the page, except while
  // the Assignment form has unsaved edits: reloading would remount and clear it.
  const live = useLiveVersion(id)
  const [liveSeen, setLiveSeen] = useState(0)
  if (live.version !== liveSeen) {
    setLiveSeen(live.version)
    if (!live.last?.self) {
      if (dirty) setHeldNote(liveText(live.last) ?? 'its details changed.')
      else setReloadKey((k) => k + 1)
    }
  }

  useEffect(() => {
    let cancelled = false
    api(`/inspections/${id}`).then(
      (d) => {
        if (cancelled) return
        setData(d)
        setLoadError(null)
      },
      (err) => !cancelled && setLoadError(err),
    )
    return () => {
      cancelled = true
    }
  }, [id, reloadKey])

  const back = { to: '/inspections', label: 'Back to inspections' }
  if (loadError) {
    return (
      <>
        <PageHeader title="Inspection" back={back} />
        <div className="card">
          <EmptyState tone="error" title={loadError.status === 404 ? 'Inspection not found' : 'This inspection couldn’t load'}>
            {loadError.message}
          </EmptyState>
        </div>
      </>
    )
  }
  if (!data) {
    return (
      <>
        <PageHeader title="Inspection" back={back} />
        <div className="card">
          <Loading />
        </div>
      </>
    )
  }

  const { inspection, inspectors } = data
  const current = inspection.revisions.find((r) => r.current)
  const editable = EDITABLE.includes(inspection.status)
  const definition = current ? current.snapshot.definition : inspection.working.definition
  const statusBadge = <InspectionStatusBadge status={inspection.status} />

  async function handleUpdate(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await api(`/inspections/${id}`, {
        method: 'PATCH',
        body: {
          inspectorId: Number(form.get('inspectorId')),
          vehiclePlate: form.get('vehiclePlate'),
          vehicleRegistrationNo: form.get('vehicleRegistrationNo'),
          modRegistrationNo: form.get('modRegistrationNo'),
        },
      })
      setNotice('Inspection updated.')
      reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        back={back}
        title={vehicleTitle(inspection.vehicle)}
        badge={current ? undefined : statusBadge}
        description={`${inspection.company.name} · ${inspection.templateName}${
          inspection.currentRevision > 1 ? ` · revision ${inspection.currentRevision}` : ''
        }`}
        actions={
          <Link className="btn" to={`/inspections/${inspection.id}/print`}>
            <Icon name="eye" /> Print view
          </Link>
        }
      />
      <JourneyStrip inspection={inspection} viewer={OFFICE_VIEWER} />
      {error && <Alert tone="danger">{error}</Alert>}
      {heldNote && (
        <Alert tone="warning" title="This inspection was updated elsewhere" onDismiss={() => setHeldNote(null)}>
          Just now, {heldNote} Your unsaved changes below are kept.
          <div className="proto-alert-actions">
            <button type="button" className="btn btn-sm" onClick={reload}>
              Reload inspection
            </button>
            <span className="subtle">Reloading discards your unsaved changes. Or save first, then reload.</span>
          </div>
        </Alert>
      )}
      {notice && (
        <Alert tone="success" onDismiss={() => setNotice('')}>
          {notice}
        </Alert>
      )}
      {inspection.status === 'returned' && inspection.recheckReason && (
        <Alert tone="warning" title={`Re-check requested by ${inspection.company.name}`}>
          <span className="prewrap">{inspection.recheckReason}</span>
        </Alert>
      )}

      <div className="split form-split">
        <div style={{ display: 'grid', gap: '1.5rem', alignContent: 'start', minWidth: 0 }}>
          {!current && <Alert tone="info">Not submitted yet — this is the inspector’s current draft and may still change.</Alert>}
          <ChecklistForm
            readOnly
            definition={definition}
            answers={current ? current.snapshot.answers : inspection.working.answers}
            vehicle={current ? current.snapshot.vehicle : inspection.vehicle}
            diagramUrl={diagramUrl(definition.damage?.diagramId)}
          />
        </div>
        <div className="proto-side" style={{ display: 'grid', gap: '1.5rem', alignContent: 'start', minWidth: 0 }}>
          {editable && (
            <section className="card" aria-labelledby="assign-title">
              <div className="card-head">
                <div>
                  <h2 id="assign-title">Assignment</h2>
                  <p>Can be changed while the checklist is with the inspector.</p>
                </div>
              </div>
              <form className="card-body form-stack" onSubmit={handleUpdate} onChange={(e) => setDirty(differsFromSaved(e.currentTarget, inspection))} key={inspection.updatedAt}>
                <Field label="Inspector">
                  <select className="select" name="inspectorId" defaultValue={inspection.inspector.id}>
                    {!inspectors.some((u) => u.id === inspection.inspector.id) && (
                      <option value={inspection.inspector.id}>{inspection.inspector.name} (no longer an active inspector)</option>
                    )}
                    {inspectors.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} — {u.username}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Vehicle plate" optional>
                  <input className="input" name="vehiclePlate" defaultValue={inspection.vehicle.plate ?? ''} maxLength={60} />
                </Field>
                <Field label="Vehicle registration no." optional>
                  <input className="input" name="vehicleRegistrationNo" defaultValue={inspection.vehicle.registrationNo ?? ''} maxLength={60} />
                </Field>
                <Field label="MOD registration no." optional>
                  <input className="input" name="modRegistrationNo" defaultValue={inspection.vehicle.modRegistrationNo ?? ''} maxLength={60} />
                </Field>
                <div className="form-actions start">
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving…' : 'Save changes'}
                  </button>
                  {dirty && <span className="subtle">Unsaved changes</span>}
                </div>
              </form>
            </section>
          )}
          <Fold title="History" meta={`Assigned to ${inspection.inspector.name}`}>
            <EventTimeline events={inspection.events} />
            {inspection.revisions.some((r) => !r.current) && (
              <div className="card-body" style={{ borderTop: '1px solid var(--border)' }}>
                <h3 style={{ marginBottom: '0.5rem' }}>Earlier revisions</h3>
                <RevisionHistory
                  revisions={inspection.revisions}
                  renderLink={(r) => <Link to={`/inspections/${inspection.id}/print?revision=${r.revision}`}>View revision {r.revision}</Link>}
                />
              </div>
            )}
          </Fold>
          {current && (
            <Fold
              title={<>Summary {statusBadge}</>}
              meta={
                current.summary.length > 0 ? (
                  `${current.summary.length} remark${current.summary.length === 1 ? '' : 's'} or action${current.summary.length === 1 ? '' : 's'}`
                ) : (
                  <span className="proto-all-clear">
                    <Icon name="check" /> No defects or remarks
                  </span>
                )
              }
              defaultOpen={current.summary.length > 0}
            >
              <SummarySection summary={current.summary} vehicle={current.snapshot.vehicle} />
            </Fold>
          )}
          <Fold title="Acknowledgement and sign-off" meta={current ? `Revision ${current.revision}` : 'Opens once the checklist is submitted'}>
            <SignoffPanel inspection={inspection} revision={current} captions={definition.signoff} />
          </Fold>
        </div>
      </div>
    </>
  )
}
