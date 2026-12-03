import { requestKey } from './assessment-form';

// Retain an uncertain create request verbatim until its idempotent response is recovered.
// onRecord runs immediately so a later failure never loses a successfully created ID.
export async function saveAssessmentDraft(api, payload, record, intent, onRecord) {
  let saved = record;
  if (!saved) {
    if (!intent.current)
      intent.current = { key: requestKey(), payload: JSON.parse(JSON.stringify(payload)) };
    saved = await api.create(intent.current.payload, intent.current.key);
    onRecord(saved);
  }
  if (saved.status !== 'draft')
    throw new Error('Esta avaliação já foi finalizada. Abra novamente pela lista.');
  const data = Object.fromEntries(Object.entries(payload).filter(([key]) => key !== 'customerId'));
  try {
    saved = await api.update(saved.id, saved.version, {
      ...data,
      expectedRevision: saved.revision,
    });
  } catch (error) {
    // A timed-out PATCH may have committed. Recover only if every submitted field still matches.
    if (error.response?.status === 409) {
      const latest = await api.get(saved.id, saved.version).catch(() => null);
      if (latest?.status === 'draft' && sameAssessmentData(latest.data, data)) {
        onRecord(latest);
        return latest;
      }
    }
    throw error;
  }
  onRecord(saved);
  return saved;
}
function sort(value) {
  if (Array.isArray(value)) return value.map(sort);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sort(value[key])]),
    );
  return value;
}

export const sameAssessmentData = (left, right) =>
  JSON.stringify(sort(left)) === JSON.stringify(sort(right));

// Preserve the exact reopen request on network retries, even after it committed.
export async function reopenAssessmentForEditing(api, source, reason, intent) {
  if (!intent.current) {
    const text = reason.trim();
    if (!text || text.length > 1000)
      throw new Error('Informe o motivo da edição, com até 1.000 caracteres.');
    intent.current = {
      id: source.id,
      version: source.version,
      payload: { expectedRevision: source.revision, reason: text },
      key: requestKey(),
    };
  }
  const request = intent.current;
  return api.reopen(request.id, request.version, request.payload, request.key);
}

// A ready PDF is immutable. Regeneration consolidates an unchanged new version.
export async function recreateAssessmentForPdf(api, source, intent) {
  if (!intent.current)
    intent.current = { reopen: { current: null }, draft: null, finalizeKey: requestKey() };
  const progress = intent.current;
  if (!progress.draft) {
    progress.draft = await reopenAssessmentForEditing(
      api,
      source,
      'Regeneração do PDF com o modelo atual, sem alteração dos dados.',
      progress.reopen,
    );
  }
  return api.finalize(
    progress.draft.id,
    progress.draft.version,
    progress.draft.revision,
    progress.finalizeKey,
  );
}
