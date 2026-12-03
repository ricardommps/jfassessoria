const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { test } = require('node:test');
const babel = require('next/dist/compiled/babel/core');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const root = path.resolve(__dirname, '../..');
const base = 'src/sections/customer/anthropometry';
function load(relative, mocks = {}) {
  const filename = path.join(root, relative);
  const nativeRequire = createRequire(filename);
  const code = babel.transformFileSync(filename, {
    presets: [[require.resolve('next/babel'), { 'preset-env': { modules: 'commonjs' } }]],
    babelrc: false,
    configFile: false,
  }).code;
  const module = { exports: {} };
  const localRequire = (name) => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (name.startsWith('.'))
      return load(
        path.relative(root, require.resolve(path.resolve(path.dirname(filename), name))),
        mocks,
      );
    return nativeRequire(name);
  };
  new Function('require', 'module', 'exports', code)(localRequire, module, module.exports);
  return module.exports;
}
const helpers = load(`${base}/utils/assessment-form.js`);
const { saveAssessmentDraft } = load(`${base}/utils/assessment-workflow.js`);
const protocol = {
  code: 'jackson-pollock-3',
  version: 'test-v1',
  name: 'Protocolo de teste',
  active: true,
  variants: [
    { equationSex: 'male', usable: true, requiredSkinfolds: ['chest', 'abdominal', 'thigh'] },
  ],
};
function completeForm() {
  const form = helpers.initialForm({
    name: 'Aluno teste',
    gender: 'Men',
    birthDate: '1990-01-01',
    weight: 70,
    height: 1.75,
  });
  form.protocol = helpers.protocolValue(protocol);
  for (const [key] of helpers.PERIMETRY_FIELDS) form.perimetry[key] = '80,5';
  for (const [key] of helpers.SKINFOLD_FIELDS) form.skinfolds[key] = '10';
  return form;
}
const payload = () => helpers.prepareAssessment(completeForm(), '123', [protocol], true).payload;

test('normaliza medidas e preserva as 15 perimetrias e 9 dobras, com um único quadril', () => {
  const { payload: body, errors } = helpers.prepareAssessment(
    completeForm(),
    '123',
    [protocol],
    true,
  );
  assert.deepEqual(errors, {});
  assert.equal(body.perimetry.hip, 80.5);
  assert.equal(Object.keys(body.perimetry).length, 15);
  assert.equal(Object.keys(body.skinfolds).length, 9);
  assert.equal('hipMax' in body.perimetry, false);
  assert.equal('results' in body, false);
  assert.equal(body.customerId, 123);
});
test('altura em metros aceita ponto e vírgula e envia centímetros em todas as operações', () => {
  for (const value of ['1.66', '1,66']) {
    const form = completeForm();
    form.heightM = value;
    const result = helpers.prepareAssessment(form, 123, [protocol], true);
    assert.deepEqual(result.errors, {});
    assert.equal(result.payload.heightCm, 166);
    assert.equal(helpers.previewPayload(result.payload).heightCm, 166);
    assert.equal('heightM' in result.payload, false);
  }
  assert.equal(helpers.initialForm({ height: 1.66 }).heightM, '1.66');
});
test('avaliação salva em centímetros reabre em metros sem converter duas vezes ou perder precisão', () => {
  for (const [value, meters] of [
    [166, 1.66],
    [166.5, 1.665],
    [166.55, 1.6655],
  ]) {
    const saved = { data: { ...payload(), heightCm: value } };
    const form = helpers.initialForm({ height: 1.8 }, saved);
    assert.equal(Number(form.heightM), meters);
    const result = helpers.prepareAssessment(form, 123, [protocol], true);
    assert.deepEqual(result.errors, {});
    assert.equal(result.payload.heightCm, value);
  }
});
test('altura ausente permanece nula no rascunho e é obrigatória para finalizar', () => {
  const form = completeForm();
  form.heightM = '';
  assert.equal(helpers.prepareAssessment(form, 123, [protocol]).payload.heightCm, null);
  assert.ok(helpers.prepareAssessment(form, 123, [protocol], true).errors.heightM);
  for (const value of ['-1.66', '0', 'abc']) {
    form.heightM = value;
    assert.ok(helpers.prepareAssessment(form, 123, [protocol]).errors.heightM);
  }
});
test('rascunho permite medidas ausentes; finalização exige todas, mesmo fora da equação', () => {
  const form = completeForm();
  form.skinfolds.biceps = '';
  form.perimetry.leftArmRelaxed = '';
  assert.deepEqual(helpers.prepareAssessment(form, '123', [protocol]).errors, {});
  const result = helpers.prepareAssessment(form, '123', [protocol], true);
  assert.ok(result.errors['skinfolds.biceps']);
  assert.ok(result.errors['perimetry.leftArmRelaxed']);
  assert.equal(result.payload.skinfolds.biceps, null);
});
test('recusa zero, negativo, valor inválido e precisão excessiva', () => {
  for (const value of ['0', '-1', '1.234', 'NaN', '1,2,3', '1e2']) {
    const form = completeForm();
    form.weightKg = value;
    assert.ok(helpers.prepareAssessment(form, 123, [protocol]).errors.weightKg, value);
  }
});
test('valida datas, sexo não informado e protocolo sem inventar valores', () => {
  assert.equal(helpers.validDate('2025-02-29'), false);
  assert.equal(helpers.validDate('2024-02-29'), true);
  assert.equal(helpers.initialForm({ gender: 'OTHER' }).equationSex, '');
  const form = completeForm();
  form.birthDate = '2099-01-01';
  form.assessmentDate = '2099-02-01';
  form.protocol = '';
  const { errors } = helpers.prepareAssessment(form, 123, [protocol], true);
  assert.ok(errors.assessmentDate);
  assert.ok(errors.protocol);
});
test('textos opcionais e limite de 5.000 caracteres; prévia recebe somente entradas de cálculo', () => {
  const form = completeForm();
  form.notes = '';
  form.interpretation = ' ';
  form.conclusion = 'x'.repeat(5001);
  const result = helpers.prepareAssessment(form, 123, [protocol], true);
  assert.equal(result.payload.notes, null);
  assert.equal(result.payload.interpretation, null);
  assert.ok(result.errors.conclusion);
  assert.equal('conclusion' in helpers.previewPayload(result.payload), false);
});
test('a validação por etapa não exige protocolo antes dos resultados', () => {
  const form = completeForm();
  form.protocol = '';
  const { errors } = helpers.prepareAssessment(form, 123, [protocol], true);
  assert.deepEqual(helpers.errorsForStep(errors, 0), {});
  assert.ok(helpers.errorsForStep(errors, 3).protocol);
});
test('exibe mensagem da API e não o erro genérico do Axios', () => {
  assert.equal(
    helpers.apiErrorMessage({
      message: 'Request failed with status code 422',
      response: { data: { message: 'Confira as medidas.' } },
    }),
    'Confira as medidas.',
  );
  assert.equal(helpers.apiErrorMessage({ response: { data: { message: ['A', 'B'] } } }), 'A B');
  assert.equal(
    helpers.apiErrorMessage({ message: 'Request failed' }, 'Falha ao salvar.'),
    'Falha ao salvar.',
  );
  assert.equal(helpers.formatAssessmentNumber(null), '—');
});
test('reenvio de criação incerta reutiliza chave e corpo e atualiza o mesmo rascunho', async () => {
  const intent = { current: null };
  const creates = [];
  const updates = [];
  let record = null;
  const server = {
    create: async (body, key) => {
      creates.push({ body: JSON.parse(JSON.stringify(body)), key });
      if (creates.length === 1) throw new Error('timeout');
      return { id: 11, version: 1, revision: 1, status: 'draft' };
    },
    update: async (id, version, body) => {
      updates.push({ id, version, body });
      return { id, version, revision: 2, status: 'draft' };
    },
  };
  await assert.rejects(
    saveAssessmentDraft(server, payload(), record, intent, (value) => {
      record = value;
    }),
  );
  const changed = payload();
  changed.weightKg = 71;
  await saveAssessmentDraft(server, changed, record, intent, (value) => {
    record = value;
  });
  assert.deepEqual(creates[0], creates[1]);
  assert.equal(updates[0].id, 11);
  assert.equal(updates[0].body.weightKg, 71);
  assert.equal(updates[0].body.expectedRevision, 1);
  assert.equal('customerId' in updates[0].body, false);
});
test('preserva ID criado quando a atualização falha', async () => {
  let record = null;
  const server = {
    create: async () => ({ id: 12, version: 1, revision: 1, status: 'draft' }),
    update: async () => {
      throw new Error('offline');
    },
  };
  await assert.rejects(
    saveAssessmentDraft(server, payload(), null, { current: null }, (value) => {
      record = value;
    }),
  );
  assert.equal(record.id, 12);
});
test('conflito de revisão não sobrescreve alterações de outra sessão', async () => {
  const body = payload();
  const { customerId, ...data } = body;
  const conflict = { response: { status: 409 } };
  const current = { id: 13, version: 1, revision: 2, status: 'draft', data };
  let accepted = null;
  const server = {
    update: async () => {
      throw conflict;
    },
    get: async () => ({ ...current, revision: 3, data: { ...data, weightKg: 99 } }),
  };
  await assert.rejects(
    saveAssessmentDraft(server, body, current, { current: null }, (value) => {
      accepted = value;
    }),
    (error) => error === conflict,
  );
  assert.equal(accepted, null);
  server.get = async () => ({ ...current, revision: 3 });
  const recovered = await saveAssessmentDraft(server, body, current, { current: null }, (value) => {
    accepted = value;
  });
  assert.equal(recovered.revision, 3);
  assert.equal(accepted.revision, 3);
});
test('não permite atualizar uma avaliação finalizada', async () => {
  await assert.rejects(
    saveAssessmentDraft({}, payload(), { status: 'finalized' }, { current: null }, () => {}),
    /finalizada/,
  );
});
test('serviços usam rotas versionadas, revisão, idempotência e download autenticado', async () => {
  const calls = [];
  const client = {
    post: async (...args) => {
      calls.push(['post', ...args]);
      return { data: { assessment: { id: 1 } } };
    },
    get: async (...args) => {
      calls.push(['get', ...args]);
      return { data: new Blob(['pdf'], { type: 'application/pdf' }) };
    },
  };
  const service = load('src/services/anthropometry.service.js', {
    'src/utils/axios': {
      API_ENDPOINTS: {},
      JF_APP_ENDPOINTS: { anthropometry: '/api/v2/anthropometry' },
      jfApi: client,
      jfAppApi: client,
    },
  });
  await service.finalizeAnthropometry(1, 2, 3, 'key');
  assert.deepEqual(calls[0], [
    'post',
    '/api/v2/anthropometry/assessments/1/versions/2/finalize',
    { expectedRevision: 3 },
    { headers: { 'Idempotency-Key': 'key' } },
  ]);
  await service.downloadAnthropometryPdf(1, 2);
  assert.deepEqual(calls[1], [
    'get',
    '/api/v2/anthropometry/assessments/1/versions/2/pdf/file',
    { responseType: 'blob' },
  ]);
  await service.reopenAnthropometry(
    1,
    2,
    { expectedRevision: 3, reason: 'Correção' },
    'reopen-key',
  );
  assert.deepEqual(calls[2], [
    'post',
    '/api/v2/anthropometry/assessments/1/versions/2/reopen',
    { expectedRevision: 3, reason: 'Correção' },
    { headers: { 'Idempotency-Key': 'reopen-key' } },
  ]);
});
const results = Object.fromEntries(
  helpers.RESULT_FIELDS.map(([key]) => [
    key,
    {
      value: 20,
      status: 'ready',
      classification:
        key === 'bmi'
          ? { label: 'Classificação da API' }
          : key === 'bodyFatPercentage'
          ? { label: 'NÃO EXIBIR' }
          : null,
    },
  ]),
);
function stateFor(step) {
  return {
    id: '123',
    form: completeForm(),
    customer: { name: 'Aluno teste' },
    protocols: [protocol],
    record: null,
    step,
    errors: {},
    busy: '',
    loading: false,
    loadError: '',
    readOnly: false,
    preview: {
      canFinalize: true,
      results,
      selection: { selectionRequired: true },
      alternatives: [],
    },
    previewLoading: false,
    pdf: null,
    change() {},
    move() {},
    saveDraft() {},
    finalize() {},
    reload() {},
  };
}
function renderScreen(state) {
  const component = load(`${base}/anthropometry-create-view.js`, {
    './use-assessment-form': { default: () => state, __esModule: true },
    'src/components/custom-breadcrumbs': {
      default: () => React.createElement('div', null, 'Breadcrumb'),
      __esModule: true,
    },
    'src/components/iconify': { default: () => null, __esModule: true },
    '../profile/profile-cover': {
      default: ({ name }) => React.createElement('div', null, name),
      __esModule: true,
    },
    'src/routes/paths': {
      paths: {
        dashboard: {
          root: '/',
          customer: { root: '/customer', anthropometry: (id) => `/customer/${id}` },
        },
      },
    },
    'src/services/anthropometry.service': {},
    notistack: { useSnackbar: () => ({ enqueueSnackbar() {} }) },
  }).default;
  return renderToStaticMarkup(React.createElement(component));
}
test('renderiza todas as seis etapas, todas as medidas e revisão sem classificação de gordura', () => {
  const screens = Array.from({ length: 6 }, (_, step) => renderScreen(stateFor(step)));
  for (const html of screens) assert.ok(html.includes('Aluno teste'));
  for (const [, label] of helpers.PERIMETRY_FIELDS) assert.ok(screens[1].includes(label), label);
  for (const [, label] of helpers.SKINFOLD_FIELDS) assert.ok(screens[2].includes(label), label);
  for (const [, label] of [...helpers.PERIMETRY_FIELDS, ...helpers.SKINFOLD_FIELDS])
    assert.ok(screens[5].includes(label), label);
  assert.ok(screens[5].includes('Finalizar avaliação'));
  assert.ok(screens[0].includes('Massa corporal'));
  assert.ok(screens[5].includes('Massa corporal'));
  assert.ok(!screens[0].includes('>Peso<'));
  assert.ok(!screens[5].includes('>Peso<'));
  assert.ok(screens[5].includes('Classificação da API'));
  assert.ok(!screens[5].includes('NÃO EXIBIR'));
  assert.ok(!screens[5].includes('Quadril máximo'));
  assert.ok(!screens[4].includes('>Finalizar avaliação<'));
});
test('finalização fica desabilitada sem prévia válida; finalizada mostra ações separadas', () => {
  const state = stateFor(5);
  state.preview = null;
  const html = renderScreen(state);
  assert.match(html, /<button[^>]*disabled[^>]*>Finalizar avaliação<\/button>/);
  state.readOnly = true;
  state.record = { id: 1, status: 'finalized', results };
  state.pdf = { status: 'not-requested' };
  const finalized = renderScreen(state);
  assert.ok(finalized.includes('Gerar PDF'));
  assert.ok(finalized.includes('Publicar para o aluno'));
  assert.ok(!finalized.includes('>Finalizar avaliação<'));
  assert.ok(!finalized.includes('>Salvar rascunho<'));
  fs.writeFileSync(
    '/private/tmp/anthropometry-review.html',
    `<!doctype html><meta charset="utf-8">${finalized}`,
  );
});

test('edição reabre a versão exibida com motivo, revisão e chave estáveis nos reenvios', async () => {
  const { reopenAssessmentForEditing } = load(`${base}/utils/assessment-workflow.js`);
  const calls = [];
  const intent = { current: null };
  const source = { id: 41, version: 2, revision: 7, status: 'published' };
  const api = {
    reopen: async (...args) => {
      calls.push(args);
      if (calls.length === 1) throw new Error('timeout');
      return { id: 41, version: 3, revision: 1, status: 'draft' };
    },
  };
  await assert.rejects(reopenAssessmentForEditing(api, source, 'Corrigir medidas', intent));
  const draft = await reopenAssessmentForEditing(api, source, 'Outro motivo', intent);
  assert.deepEqual(calls[0], calls[1]);
  assert.deepEqual(calls[0].slice(0, 3), [
    41,
    2,
    { expectedRevision: 7, reason: 'Corrigir medidas' },
  ]);
  assert.equal(draft.version, 3);
  assert.equal(source.status, 'published');
});

test('motivo vazio não envia solicitação de edição', async () => {
  const { reopenAssessmentForEditing } = load(`${base}/utils/assessment-workflow.js`);
  let calls = 0;
  const api = {
    reopen: async () => {
      calls++;
    },
  };
  await assert.rejects(reopenAssessmentForEditing(api, {}, ' ', { current: null }), /motivo/);
  assert.equal(calls, 0);
});

test('regeneração consolida a nova versão sem alterar ou salvar os dados anteriores', async () => {
  const { recreateAssessmentForPdf } = load(`${base}/utils/assessment-workflow.js`);
  const calls = [];
  const source = { id: 42, version: 1, revision: 4, status: 'finalized', data: payload() };
  const before = JSON.stringify(source);
  const api = {
    reopen: async (...args) => {
      calls.push(['reopen', ...args]);
      return { id: 42, version: 2, revision: 1, status: 'draft' };
    },
    finalize: async (...args) => {
      calls.push(['finalize', ...args]);
      return { id: 42, version: 2, revision: 2, status: 'finalized' };
    },
  };
  const finalized = await recreateAssessmentForPdf(api, source, { current: null });
  assert.equal(finalized.version, 2);
  assert.deepEqual(calls[0].slice(0, 3), ['reopen', 42, 1]);
  assert.deepEqual(calls[1].slice(0, 4), ['finalize', 42, 2, 1]);
  assert.equal(calls.length, 2);
  assert.equal(JSON.stringify(source), before);
});

test('regeneração recupera criação incerta e repete a finalização sem abrir outra versão', async () => {
  const { recreateAssessmentForPdf } = load(`${base}/utils/assessment-workflow.js`);
  const intent = { current: null };
  const opens = [];
  const finals = [];
  const source = { id: 43, version: 1, revision: 2 };
  const api = {
    reopen: async (...args) => {
      opens.push(args);
      if (opens.length === 1) throw new Error('timeout');
      return { id: 43, version: 2, revision: 1 };
    },
    finalize: async (...args) => {
      finals.push(args);
      if (finals.length === 1) throw new Error('timeout');
      return { id: 43, version: 2, revision: 2, status: 'finalized' };
    },
  };
  await assert.rejects(recreateAssessmentForPdf(api, source, intent));
  await assert.rejects(recreateAssessmentForPdf(api, source, intent));
  const result = await recreateAssessmentForPdf(api, source, intent);
  assert.deepEqual(opens[0], opens[1]);
  assert.deepEqual(finals[0], finals[1]);
  assert.equal(opens.length, 2);
  assert.equal(result.version, 2);
});

test('conflito ao reabrir não tenta finalizar ou sobrescrever a avaliação', async () => {
  const { recreateAssessmentForPdf } = load(`${base}/utils/assessment-workflow.js`);
  const error = {
    response: { status: 409, data: { message: 'Já existe uma edição em andamento.' } },
  };
  let finalized = false;
  const api = {
    reopen: async () => {
      throw error;
    },
    finalize: async () => {
      finalized = true;
    },
  };
  await assert.rejects(
    recreateAssessmentForPdf(api, { id: 44, version: 1, revision: 3 }, { current: null }),
    (value) => value === error,
  );
  assert.equal(finalized, false);
});

test('detalhes oferecem edição e regeneração para PDF pronto, inclusive em avaliação publicada', () => {
  const state = stateFor(5);
  state.readOnly = true;
  state.record = { id: 1, version: 2, status: 'published', results };
  state.pdf = { status: 'ready' };
  const html = renderScreen(state);
  assert.ok(html.includes('Editar avaliação'));
  assert.ok(html.includes('Regerar PDF'));
  assert.ok(html.includes('Visualizar PDF'));
  assert.ok(html.includes('Versão 2'));
  assert.ok(!html.includes('Publicar para o aluno'));
  state.regenerationPending = true;
  const pending = renderScreen(state);
  assert.ok(pending.includes('Continuar regeneração'));
  const editButton = [...pending.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].find(
    ([, , content]) =>
      content
        .replace(/<style[\s\S]*?<\/style>/g, '')
        .replace(/<[^>]*>/g, '')
        .trim() === 'Editar avaliação',
  );
  assert.ok(editButton);
  assert.match(editButton[1], /\bdisabled/);
});

test('download usa nome do aluno, data e versão da avaliação, sem acentos', () => {
  assert.equal(
    helpers.assessmentPdfFilename({
      customer: { name: 'Ricardo Matta' },
      data: { assessmentDate: '2026-12-02' },
      version: 1,
    }),
    'avaliacao-antropometrica-ricardo-matta-data-2026-12-02-v1.pdf',
  );
  assert.equal(
    helpers.assessmentPdfFilename({
      customer: { name: 'Josué / D’Ávila' },
      data: { assessmentDate: '2026-12-02' },
      version: 2,
    }),
    'avaliacao-antropometrica-josue-d-avila-data-2026-12-02-v2.pdf',
  );
});
