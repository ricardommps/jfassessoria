import { useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'src/routes/hook';
import { paths } from 'src/routes/paths';
import * as api from 'src/services/anthropometry.service';

import {
  apiErrorMessage,
  errorsForStep,
  initialForm,
  prepareAssessment,
  previewPayload,
  protocolValue,
  requestKey,
  validId,
} from './utils/assessment-form';
import {
  recreateAssessmentForPdf,
  reopenAssessmentForEditing,
  sameAssessmentData,
  saveAssessmentDraft,
} from './utils/assessment-workflow';

export default function useAssessmentForm() {
  const { id } = useParams();
  const router = useRouter();
  const search = useSearchParams();
  const assessmentId = search.get('assessmentId');
  const version = search.get('version');
  const { enqueueSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const [customer, setCustomer] = useState(null);
  const [protocols, setProtocols] = useState([]);
  const [form, setForm] = useState(null);
  const [record, setRecord] = useState(null);
  const recordRef = useRef(null);
  const createIntent = useRef(null);
  const actionKeys = useRef({});
  const reopenIntent = useRef(null);
  const regenerationIntent = useRef(null);
  const working = useRef(false);
  const [busy, setBusy] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [previewRetry, setPreviewRetry] = useState(0);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [pdf, setPdf] = useState(null);
  const readOnly = !!record && record.status !== 'draft';

  const acceptRecord = (value) => {
    recordRef.current = value;
    setRecord(value);
    if (value.pdf) setPdf(value.pdf);
    queryClient.invalidateQueries({ queryKey: ['anthropometry', String(id)] });
  };

  useEffect(() => {
    if (
      String(recordRef.current?.customer.id) === String(id) &&
      String(recordRef.current?.id) === assessmentId &&
      String(recordRef.current?.version) === version
    )
      return undefined;
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setLoadError('');
    async function load() {
      try {
        if (
          !validId(id) ||
          (assessmentId && (!validId(assessmentId) || !validId(version))) ||
          (!assessmentId && version)
        )
          throw new Error('Avaliação ou aluno inválido.');
        const [student, catalog, saved] = await Promise.all([
          api.getAnthropometryCustomer(id, controller.signal),
          api.getAnthropometryProtocols(controller.signal),
          assessmentId
            ? api.getAnthropometryAssessment(assessmentId, version, controller.signal)
            : null,
        ]);
        if (saved && String(saved.customer.id) !== String(id))
          throw new Error('Esta avaliação pertence a outro aluno.');
        if (!active) return;
        setCustomer(student);
        setProtocols(catalog.items);
        setForm(initialForm(student, saved));
        recordRef.current = saved;
        setRecord(saved);
        setPdf(saved?.pdf || null);
        createIntent.current = null;
        actionKeys.current = {};
        reopenIntent.current = null;
        regenerationIntent.current = null;
        setStep(saved && saved.status !== 'draft' ? 5 : 0);
      } catch (error) {
        if (active) setLoadError(apiErrorMessage(error, 'Não foi possível carregar a avaliação.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, assessmentId, version, retry]);

  const prepared = useMemo(
    () => (form ? prepareAssessment(form, id, protocols) : null),
    [form, id, protocols],
  );
  const inputKey =
    prepared && !Object.keys(prepared.errors).length
      ? JSON.stringify(previewPayload(prepared.payload))
      : '';
  useEffect(() => {
    if (!inputKey || readOnly) {
      setPreviewLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    let active = true;
    setPreviewLoading(true);
    setPreviewError('');
    const timer = setTimeout(async () => {
      try {
        const result = await api.previewAnthropometry(JSON.parse(inputKey), controller.signal);
        if (!active) return;
        setPreview({ key: inputKey, data: result });
        if (
          result.selection?.preferredProtocol &&
          !result.selection.selectionRequired &&
          !JSON.parse(inputKey).protocol
        ) {
          setForm((current) => ({
            ...current,
            protocol: protocolValue(result.selection.preferredProtocol),
          }));
        }
      } catch (error) {
        if (active)
          setPreviewError(apiErrorMessage(error, 'Não foi possível calcular os resultados.'));
      } finally {
        if (active) setPreviewLoading(false);
      }
    }, 500);
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputKey, readOnly, previewRetry]);
  const currentPreview = preview?.key === inputKey && !previewError ? preview.data : null;

  function change(path, value) {
    if (working.current || readOnly) return;
    setForm((current) => {
      const [group, key] = path.split('.');
      return key
        ? { ...current, [group]: { ...current[group], [key]: value } }
        : { ...current, [path]: value };
    });
    setErrors((current) => ({ ...current, [path]: undefined }));
    setNotice('');
  }
  function move(target) {
    if (working.current) return;
    if (target > step) {
      const validation = prepareAssessment(form, id, protocols, true);
      const blocked = Object.assign(
        {},
        ...Array.from({ length: target }, (_, index) => errorsForStep(validation.errors, index)),
      );
      setErrors(blocked);
      if (Object.keys(blocked).length) {
        setNotice('Confira os campos destacados antes de continuar.');
        return;
      }
      if (target >= 4 && !currentPreview?.canFinalize) {
        setNotice('Aguarde a validação dos resultados e escolha um protocolo válido.');
        return;
      }
    }
    setNotice('');
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function run(name, operation) {
    if (working.current) return false;
    working.current = true;
    setBusy(name);
    setNotice('');
    try {
      await operation();
      return true;
    } catch (error) {
      const message = apiErrorMessage(error);
      setNotice(message);
      const fields = error.response?.data?.errors;
      if (Array.isArray(fields))
        setErrors(
          Object.fromEntries(
            fields.map((item) => [
              item.field === 'heightCm' ? 'heightM' : item.field,
              item.message,
            ]),
          ),
        );
      enqueueSnackbar(message, { variant: 'error' });
      return false;
    } finally {
      working.current = false;
      setBusy('');
    }
  }
  async function save() {
    if (Object.keys(prepared.errors).length) {
      setErrors(prepared.errors);
      throw new Error('Confira os campos informados antes de salvar.');
    }
    const saved = await saveAssessmentDraft(
      {
        create: api.createAnthropometryDraft,
        update: api.updateAnthropometryDraft,
        get: api.getAnthropometryAssessment,
      },
      prepared.payload,
      recordRef.current,
      createIntent,
      acceptRecord,
    );
    router.replace(
      `${paths.dashboard.customer.anthropometryNew(id)}?assessmentId=${saved.id}&version=${
        saved.version
      }`,
    );
    return saved;
  }
  function keyFor(action, saved) {
    const token = `${action}:${saved.id}:${saved.version}:${saved.revision}`;
    if (!actionKeys.current[token]) actionKeys.current[token] = requestKey();
    return actionKeys.current[token];
  }
  const saveDraft = () =>
    run('save', async () => {
      await save();
      enqueueSnackbar('Rascunho salvo.', { variant: 'success' });
    });
  const finalize = () =>
    run('finalize', async () => {
      const validation = prepareAssessment(form, id, protocols, true);
      setErrors(validation.errors);
      if (
        step !== 5 ||
        Object.keys(validation.errors).length ||
        !currentPreview?.canFinalize ||
        previewLoading
      )
        throw new Error('Revise os dados e aguarde a validação antes de finalizar.');
      const saved = await save();
      let finalized;
      try {
        finalized = await api.finalizeAnthropometry(
          saved.id,
          saved.version,
          saved.revision,
          keyFor('finalize', saved),
        );
      } catch (error) {
        // A connection failure may happen after the finalization committed.
        const latest = await api
          .getAnthropometryAssessment(saved.id, saved.version)
          .catch(() => null);
        if (!latest || latest.status === 'draft' || !sameAssessmentData(latest.data, saved.data))
          throw error;
        finalized = latest;
      }
      acceptRecord(finalized);
      setForm(initialForm(customer, finalized));
      enqueueSnackbar('Avaliação finalizada.', { variant: 'success' });
      router.replace(paths.dashboard.customer.anthropometry(id));
    });
  function showVersion(saved) {
    acceptRecord(saved);
    setForm(initialForm(customer, saved));
    setErrors({});
    setPreview(null);
    setStep(saved.status === 'draft' ? 0 : 5);
    router.replace(
      `${paths.dashboard.customer.anthropometryNew(id)}?assessmentId=${saved.id}&version=${
        saved.version
      }`,
    );
  }
  const reopen = (reason) =>
    run('reopen', async () => {
      if (!readOnly || regenerationIntent.current)
        throw new Error('Conclua a operação atual antes de editar.');
      const draft = await reopenAssessmentForEditing(
        { reopen: api.reopenAnthropometry },
        recordRef.current,
        reason,
        reopenIntent,
      );
      showVersion(draft);
      reopenIntent.current = null;
      enqueueSnackbar('Avaliação aberta para edição.', { variant: 'success' });
    });
  async function generatePdfFor(saved) {
    if (saved.pdf?.status === 'failed')
      delete actionKeys.current[`pdf:${saved.id}:${saved.version}:${saved.revision}`];
    await api.requestAnthropometryPdf(
      saved.id,
      saved.version,
      saved.revision,
      keyFor('pdf', saved),
    );
    const status = await api.getAnthropometryPdf(saved.id, saved.version);
    setPdf(status);
    if (status.status === 'failed')
      throw new Error('Não foi possível gerar o PDF. Tente novamente.');
    enqueueSnackbar(
      status.status === 'ready'
        ? 'PDF pronto para revisão.'
        : 'PDF em processamento. Atualize o status em instantes.',
      { variant: 'success' },
    );
  }
  const generatePdf = () =>
    run('pdf', async () => {
      const saved = await api.getAnthropometryAssessment(
        recordRef.current.id,
        recordRef.current.version,
      );
      acceptRecord(saved);
      await generatePdfFor(saved);
    });
  const regeneratePdf = () =>
    run('regenerate-pdf', async () => {
      if (!readOnly || reopenIntent.current)
        throw new Error('Conclua a edição em andamento antes de regerar o PDF.');
      const finalized = await recreateAssessmentForPdf(
        { reopen: api.reopenAnthropometry, finalize: api.finalizeAnthropometry },
        recordRef.current,
        regenerationIntent,
      );
      showVersion(finalized);
      regenerationIntent.current = null;
      await generatePdfFor(finalized);
    });
  const resumeRegeneration = () =>
    run('resume-regeneration', async () => {
      const draft = regenerationIntent.current?.draft;
      if (!draft) throw new Error('Nenhuma versão em andamento para revisar.');
      const latest = await api.getAnthropometryAssessment(draft.id, draft.version);
      showVersion(latest);
      regenerationIntent.current = null;
    });
  const refreshPdf = () =>
    run('pdf-status', async () => {
      const saved = recordRef.current;
      setPdf(await api.getAnthropometryPdf(saved.id, saved.version));
    });
  const publish = () =>
    run('publish', async () => {
      if (regenerationIntent.current || reopenIntent.current)
        throw new Error('Conclua a edição ou regeneração em andamento antes de publicar.');
      const saved = await api.getAnthropometryAssessment(
        recordRef.current.id,
        recordRef.current.version,
      );
      acceptRecord(saved);
      const published =
        saved.status === 'published'
          ? saved
          : await api.publishAnthropometry(
              saved.id,
              saved.version,
              saved.revision,
              keyFor('publish', saved),
            );
      acceptRecord(published);
      enqueueSnackbar('Avaliação publicada para o aluno.', { variant: 'success' });
    });

  return {
    id,
    customer,
    protocols,
    form,
    record,
    step,
    busy,
    loading,
    loadError,
    errors,
    notice,
    readOnly,
    close: () => router.push(paths.dashboard.customer.anthropometry(id)),
    preview: currentPreview,
    previewLoading,
    previewError,
    pdf,
    change,
    move,
    saveDraft,
    finalize,
    generatePdf,
    refreshPdf,
    publish,
    reopen,
    regeneratePdf,
    resumeRegeneration,
    regenerationDraftExists: !!regenerationIntent.current?.draft,
    reopenPending: !!reopenIntent.current,
    regenerationPending: !!regenerationIntent.current,
    reload: () => setRetry((value) => value + 1),
    retryPreview: () => setPreviewRetry((value) => value + 1),
  };
}
