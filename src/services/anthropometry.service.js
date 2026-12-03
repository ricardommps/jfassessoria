import { API_ENDPOINTS, JF_APP_ENDPOINTS, jfApi, jfAppApi } from 'src/utils/axios';

const base = JF_APP_ENDPOINTS.anthropometry;
const versionPath = (id, version) => `${base}/assessments/${id}/versions/${version}`;
const writeOptions = (key) => ({ headers: { 'Idempotency-Key': key } });

export const getAnthropometryCustomer = (id, signal) =>
  jfAppApi.get(`${API_ENDPOINTS.profile}/${id}`, { signal }).then(({ data }) => data);
export const getAnthropometryProtocols = (signal) =>
  jfApi
    .get(`${base}/protocols`, { params: { includeInactive: true }, signal })
    .then(({ data }) => data);
export const previewAnthropometry = (payload, signal) =>
  jfApi.post(`${base}/preview`, payload, { signal }).then(({ data }) => data);
export const getAnthropometryAssessment = (id, version, signal) =>
  jfApi.get(versionPath(id, version), { signal }).then(({ data }) => data.assessment);
export const createAnthropometryDraft = (payload, key) =>
  jfApi.post(`${base}/assessments`, payload, writeOptions(key)).then(({ data }) => data.assessment);
export const updateAnthropometryDraft = (id, version, payload) =>
  jfApi.patch(versionPath(id, version), payload).then(({ data }) => data.assessment);
export const finalizeAnthropometry = (id, version, revision, key) =>
  jfApi
    .post(`${versionPath(id, version)}/finalize`, { expectedRevision: revision }, writeOptions(key))
    .then(({ data }) => data.assessment);
export const reopenAnthropometry = (id, version, payload, key) =>
  jfApi
    .post(`${versionPath(id, version)}/reopen`, payload, writeOptions(key))
    .then(({ data }) => data.assessment);
export const getAnthropometryPdf = (id, version, signal) =>
  jfApi.get(`${versionPath(id, version)}/pdf`, { signal }).then(({ data }) => data);
export const requestAnthropometryPdf = (id, version, revision, key) =>
  jfApi
    .post(
      `${versionPath(id, version)}/pdf/retry`,
      { expectedRevision: revision },
      writeOptions(key),
    )
    .then(({ data }) => data);
export const publishAnthropometry = (id, version, revision, key) =>
  jfApi
    .post(`${versionPath(id, version)}/publish`, { expectedRevision: revision }, writeOptions(key))
    .then(({ data }) => data.assessment);
export const getAnthropometryHistory = (customerId, page, signal) =>
  jfApi
    .get(`${base}/customers/${customerId}/assessments`, { params: { page, pageSize: 10 }, signal })
    .then(({ data }) => data);

export async function downloadAnthropometryPdf(id, version) {
  try {
    const { data } = await jfApi.get(`${versionPath(id, version)}/pdf/file`, {
      responseType: 'blob',
    });
    if (data.type && !data.type.includes('pdf'))
      throw new Error('A API não retornou um arquivo PDF.');
    return data;
  } catch (error) {
    if (typeof Blob !== 'undefined' && error.response?.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text());
      } catch {
        /* Preserve the original error when the response is not JSON. */
      }
    }
    throw error;
  }
}
