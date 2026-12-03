export const PERIMETRY_FIELDS = [
  ['shoulders', 'Ombros'],
  ['chest', 'Peitoral'],
  ['abdomen', 'Abdômen'],
  ['waist', 'Cintura'],
  ['hip', 'Quadril'],
  ['neck', 'Pescoço'],
  ['wrist', 'Punho'],
  ['rightArmContracted', 'Braço direito contraído'],
  ['rightArmRelaxed', 'Braço direito relaxado'],
  ['leftArmContracted', 'Braço esquerdo contraído'],
  ['leftArmRelaxed', 'Braço esquerdo relaxado'],
  ['rightThigh', 'Coxa direita'],
  ['leftThigh', 'Coxa esquerda'],
  ['rightCalf', 'Panturrilha direita'],
  ['leftCalf', 'Panturrilha esquerda'],
];
export const SKINFOLD_FIELDS = [
  ['subscapular', 'Subescapular'],
  ['triceps', 'Tríceps'],
  ['biceps', 'Bíceps'],
  ['chest', 'Peitoral'],
  ['midaxillary', 'Axilar média'],
  ['abdominal', 'Abdominal'],
  ['suprailiac', 'Suprailíaca'],
  ['thigh', 'Coxa'],
  ['calf', 'Panturrilha medial'],
];
export const RESULT_FIELDS = [
  ['bmi', 'IMC', 'kg/m²'],
  ['waistHipRatio', 'RCQ', ''],
  ['waistHeightRatio', 'RCE', ''],
  ['skinfoldSumMm', 'Somatório das dobras do protocolo', 'mm'],
  ['bodyDensity', 'Densidade corporal', 'g/cm³'],
  ['bodyFatPercentage', 'Gordura corporal', '%'],
  ['fatMassKg', 'Massa gorda', 'kg'],
  ['fatFreeMassKg', 'Massa livre de gordura', 'kg'],
];
export const FORM_STEPS = [
  'Dados básicos',
  'Perimetria',
  'Dobras cutâneas',
  'Resultados',
  'Conclusão',
  'Revisão',
];
export const protocolValue = (protocol) =>
  protocol ? `${protocol.code}::${protocol.version}` : '';
export const validId = (value) =>
  /^\d+$/.test(String(value)) && Number(value) > 0 && Number(value) <= 2147483647;
export const dateOnly = (value) => (value ? String(value).split('T')[0] : '');
export function todayInSaoPaulo() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
const strings = (fields, source = {}) =>
  Object.fromEntries(fields.map(([key]) => [key, source[key] == null ? '' : String(source[key])]));
export function initialForm(customer = {}, assessment = null) {
  const data = assessment?.data;
  const gender = String(customer.gender || '').toLowerCase();
  const sex = ['men', 'male', 'masculino'].includes(gender)
    ? 'male'
    : ['women', 'female', 'feminino'].includes(gender)
    ? 'female'
    : '';
  return {
    assessmentDate: dateOnly(data?.assessmentDate) || todayInSaoPaulo(),
    birthDate: dateOnly(data ? data.birthDate : customer.birthDate),
    equationSex: data ? data.equationSex || '' : sex,
    weightKg:
      (data ? data.weightKg : customer.weight) == null
        ? ''
        : String(data ? data.weightKg : customer.weight),
    heightM:
      (data ? data.heightCm : customer.height) == null
        ? ''
        : String(data ? Number((Number(data.heightCm) / 100).toFixed(4)) : customer.height),
    protocol: protocolValue(data?.protocol),
    perimetry: strings(PERIMETRY_FIELDS, data?.perimetry),
    skinfolds: strings(SKINFOLD_FIELDS, data?.skinfolds),
    notes: data?.notes || '',
    interpretation: data?.interpretation || '',
    conclusion: data?.conclusion || '',
  };
}
export function prepareAssessment(form, customerId, protocols = [], complete = false) {
  const errors = {};
  const today = todayInSaoPaulo();
  if (!validId(customerId)) errors.customerId = 'Aluno inválido.';
  if (!validDate(form.assessmentDate) || form.assessmentDate > today)
    errors.assessmentDate = 'Informe uma data válida, até hoje.';
  if (form.birthDate && (!validDate(form.birthDate) || form.birthDate > form.assessmentDate))
    errors.birthDate = 'Confira a data de nascimento.';
  if (complete && !form.birthDate) errors.birthDate = 'Informe a data de nascimento.';
  if (
    (form.equationSex && !['male', 'female'].includes(form.equationSex)) ||
    (complete && !form.equationSex)
  )
    errors.equationSex = 'Selecione o sexo utilizado na equação.';
  const measure = (value, path, decimals = 2) => {
    const text = String(value ?? '').trim();
    if (!text) {
      if (complete) errors[path] = 'Informe esta medida.';
      return null;
    }
    const number = Number(text.replace(',', '.'));
    if (
      !new RegExp(`^\\d+(?:[.,]\\d{1,${decimals}})?$`).test(text) ||
      !Number.isFinite(number) ||
      number <= 0 ||
      number > 9999999999.99
    )
      errors[path] = `Informe um valor positivo, com até ${decimals} casas decimais.`;
    return number;
  };
  const selected = protocols.find((item) => protocolValue(item) === form.protocol);
  if (form.protocol && !selected)
    errors.protocol = 'Protocolo não encontrado. Atualize o catálogo.';
  if (complete && !selected) errors.protocol = 'Escolha um protocolo na etapa Resultados.';
  const heightM = measure(form.heightM, 'heightM', 4);
  const payload = {
    customerId: Number(customerId),
    assessmentDate: form.assessmentDate,
    birthDate: form.birthDate || null,
    equationSex: form.equationSex || null,
    weightKg: measure(form.weightKg, 'weightKg'),
    heightCm: heightM == null ? null : Number((heightM * 100).toFixed(2)),
    protocol: selected ? { code: selected.code, version: selected.version } : null,
    perimetry: Object.fromEntries(
      PERIMETRY_FIELDS.map(([key]) => [key, measure(form.perimetry[key], `perimetry.${key}`)]),
    ),
    skinfolds: Object.fromEntries(
      SKINFOLD_FIELDS.map(([key]) => [key, measure(form.skinfolds[key], `skinfolds.${key}`)]),
    ),
  };
  for (const field of ['notes', 'interpretation', 'conclusion']) {
    const value = form[field] || '';
    if (value.length > 5000) errors[field] = 'Use até 5.000 caracteres.';
    payload[field] = value.trim() ? value : null;
  }
  return { payload, errors };
}
export function previewPayload(payload) {
  return Object.fromEntries(
    Object.entries(payload).filter(
      ([key]) => !['notes', 'interpretation', 'conclusion'].includes(key),
    ),
  );
}
export function errorsForStep(errors, step) {
  return Object.fromEntries(
    Object.entries(errors).filter(
      ([path]) =>
        step === 5 ||
        (step === 0 &&
          !path.includes('.') &&
          !['notes', 'interpretation', 'conclusion', 'protocol'].includes(path)) ||
        (step === 1 && path.startsWith('perimetry.')) ||
        (step === 2 && path.startsWith('skinfolds.')) ||
        (step === 3 && path === 'protocol') ||
        (step === 4 && ['notes', 'interpretation', 'conclusion'].includes(path)),
    ),
  );
}
export const fieldLabel = (path) => {
  const [group, key] = String(path).split('.');
  if (group === 'perimetry') return PERIMETRY_FIELDS.find(([name]) => name === key)?.[1] || path;
  if (group === 'skinfolds') return SKINFOLD_FIELDS.find(([name]) => name === key)?.[1] || path;
  return (
    {
      assessmentDate: 'Data da avaliação',
      birthDate: 'Data de nascimento',
      equationSex: 'Sexo da equação',
      weightKg: 'Massa corporal',
      heightCm: 'Altura',
      heightM: 'Altura',
      protocol: 'Protocolo',
      ageYears: 'Idade',
    }[path] || path
  );
};
export function apiErrorMessage(error, fallback = 'Não foi possível concluir. Tente novamente.') {
  const message = error?.response?.data?.message;
  if (Array.isArray(message))
    return message.filter((item) => typeof item === 'string').join(' ') || fallback;
  return typeof message === 'string' && message.trim()
    ? message
    : !error?.response && error?.message && !error.message.toLowerCase().includes('request failed')
    ? error.message
    : fallback;
}
export const requestKey = () =>
  (typeof crypto !== 'undefined' ? crypto.randomUUID?.() : null) ||
  `assessment-${Date.now()}-${Math.random().toString(36).slice(2)}`;
export function formatAssessmentNumber(value, digits = 2) {
  return value === null || value === undefined || !Number.isFinite(Number(value))
    ? '—'
    : Number(value).toLocaleString('pt-BR', { maximumFractionDigits: digits });
}
export const formatAssessmentDate = (value) =>
  validDate(dateOnly(value)) ? dateOnly(value).split('-').reverse().join('/') : '—';

export function assessmentPdfFilename(assessment) {
  const name =
    (assessment?.customer?.name || 'aluno')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 120)
      .replace(/^-+|-+$/g, '') || 'aluno';
  return `avaliacao-antropometrica-${name}-data-${dateOnly(assessment?.data?.assessmentDate)}-v${
    assessment?.version || 1
  }.pdf`;
}
