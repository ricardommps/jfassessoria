'use client';

import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Stack,
  Step,
  StepButton,
  Stepper,
  TextField,
  Typography,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { useEffect, useState } from 'react';
import CustomBreadcrumbs from 'src/components/custom-breadcrumbs';
import Iconify from 'src/components/iconify';
import { paths } from 'src/routes/paths';
import { downloadAnthropometryPdf } from 'src/services/anthropometry.service';

import ProfileCover from '../profile/profile-cover';
import AssessmentResults from './components/assessment-results';
import AssessmentReview from './components/assessment-review';
import useAssessmentForm from './use-assessment-form';
import {
  apiErrorMessage,
  assessmentPdfFilename,
  fieldLabel,
  FORM_STEPS,
  formatAssessmentNumber,
  PERIMETRY_FIELDS,
  protocolValue,
  SKINFOLD_FIELDS,
} from './utils/assessment-form';

export default function AnthropometryCreateView() {
  const state = useAssessmentForm();
  const {
    id,
    form,
    customer,
    protocols,
    record,
    loading,
    loadError,
    step,
    errors,
    busy,
    readOnly,
    preview,
    previewLoading,
    previewError,
    pdf,
  } = state;
  const [pdfPreview, setPdfPreview] = useState(null);
  const pdfUrl = pdfPreview?.url;
  const [openingPdf, setOpeningPdf] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editReason, setEditReason] = useState('');
  const { enqueueSnackbar } = useSnackbar();
  const keepScreenAwake = !!form && !loading && !loadError && !readOnly;

  useEffect(() => {
    if (!keepScreenAwake || !navigator.wakeLock) return undefined;

    let screenLock;
    let requesting = false;
    let disposed = false;

    async function requestScreenLock() {
      if (requesting || document.visibilityState !== 'visible') return;
      if (screenLock && !screenLock.released) return;

      requesting = true;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (disposed || document.visibilityState !== 'visible') {
          await lock.release();
        } else {
          screenLock = lock;
        }
      } catch {
        // The browser or device can deny the lock, including in low-power mode.
      } finally {
        requesting = false;
      }
    }

    document.addEventListener('visibilitychange', requestScreenLock);
    requestScreenLock();

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', requestScreenLock);
      if (screenLock && !screenLock.released) {
        screenLock.release().catch(() => undefined);
      }
    };
  }, [keepScreenAwake]);

  useEffect(
    () => () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    },
    [pdfUrl],
  );
  const selected = protocols.find((item) => protocolValue(item) === form?.protocol);
  const locked = !!preview?.selection?.preferredProtocol && !preview.selection.selectionRequired;
  const variant = selected?.variants.find((item) => item.equationSex === form?.equationSex);
  const working = !!busy || openingPdf;
  const canSharePdf =
    !!pdfPreview &&
    typeof navigator.share === 'function' &&
    navigator.canShare?.({ files: [pdfPreview.file] });

  async function openPdf() {
    if (openingPdf) return;
    setOpeningPdf(true);
    try {
      const blob = await downloadAnthropometryPdf(record.id, record.version);
      const file = new File([blob], assessmentPdfFilename(record), { type: 'application/pdf' });
      setPdfPreview({ file, url: URL.createObjectURL(file) });
    } catch (error) {
      enqueueSnackbar(apiErrorMessage(error, 'Não foi possível abrir o PDF.'), {
        variant: 'error',
      });
    } finally {
      setOpeningPdf(false);
    }
  }

  async function sharePdf() {
    try {
      await navigator.share({ files: [pdfPreview.file] });
    } catch (error) {
      if (error.name !== 'AbortError') {
        enqueueSnackbar('Não foi possível compartilhar o PDF. Baixe o arquivo para enviar.', {
          variant: 'error',
        });
      }
    }
  }

  const input = (path, label, options = {}) => {
    const [group, key] = path.split('.');
    const value = key ? form[group][key] : form[path];
    const { unit, ...props } = options;
    return (
      <TextField
        fullWidth
        label={label}
        value={value}
        onChange={(event) => state.change(path, event.target.value)}
        error={!!errors[path]}
        helperText={errors[path]}
        disabled={working}
        {...(unit
          ? {
              inputProps: { inputMode: 'decimal' },
              InputProps: { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> },
            }
          : {})}
        {...props}
      />
    );
  };
  const measures = (fields, group, unit) => (
    <Grid container spacing={2.5}>
      {fields.map(([key, label]) => (
        <Grid key={key} item xs={12} sm={6} md={4}>
          {input(`${group}.${key}`, label, { unit, required: true })}
          {group === 'skinfolds' && variant?.requiredSkinfolds?.includes(key) && (
            <Typography variant="caption" color="text.secondary">
              Utilizada no protocolo selecionado
            </Typography>
          )}
        </Grid>
      ))}
    </Grid>
  );

  return (
    <Container maxWidth="lg">
      <CustomBreadcrumbs
        heading={
          readOnly
            ? 'Avaliação antropométrica'
            : record
            ? 'Editar avaliação antropométrica'
            : 'Nova avaliação antropométrica'
        }
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Alunos', href: paths.dashboard.customer.root },
          { name: 'Avaliação antropométrica', href: paths.dashboard.customer.anthropometry(id) },
          { name: readOnly ? 'Detalhes' : record ? 'Editar avaliação' : 'Nova avaliação' },
        ]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress aria-label="Carregando avaliação" />
        </Box>
      ) : loadError ? (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={state.reload}>
              Tentar novamente
            </Button>
          }
        >
          {loadError}
        </Alert>
      ) : (
        form && (
          <>
            <Card sx={{ height: 240, mb: 3 }}>
              <ProfileCover
                name={`Avaliação antropométrica - ${customer?.name || ''}`}
                avatar={customer?.avatar}
              />
            </Card>
            <Card sx={{ p: { xs: 2, md: 3 } }}>
              <Stack spacing={3}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  spacing={2}
                  alignItems={{ sm: 'center' }}
                >
                  <Box>
                    <Typography variant="h6">
                      {readOnly
                        ? 'Avaliação antropométrica'
                        : record
                        ? 'Editar avaliação'
                        : 'Nova avaliação'}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {readOnly
                        ? 'Confira os dados consolidados, gere o PDF e publique para o aluno.'
                        : 'Preencha as medidas, confira os resultados e revise antes de finalizar.'}
                    </Typography>
                  </Box>
                  <Stack
                    direction="row"
                    spacing={1}
                    alignItems="center"
                    sx={{ alignSelf: 'flex-start', flexWrap: 'wrap', gap: 1 }}
                  >
                    {readOnly && (
                      <Button
                        variant="outlined"
                        disabled={working || state.regenerationPending}
                        onClick={() => setEditOpen(true)}
                        startIcon={<Iconify icon="solar:pen-bold" />}
                      >
                        Editar avaliação
                      </Button>
                    )}
                    {readOnly && (
                      <Button variant="outlined" disabled={working} onClick={state.close}>
                        Fechar
                      </Button>
                    )}
                    {record && <Chip label={`Versão ${record.version}`} size="small" />}
                    <Chip
                      color={record?.status === 'published' ? 'success' : 'default'}
                      label={
                        record?.status === 'published'
                          ? 'Publicada'
                          : readOnly
                          ? 'Finalizada'
                          : 'Rascunho'
                      }
                    />
                  </Stack>
                </Stack>
                {!readOnly && (
                  <Box
                    sx={{
                      minWidth: 0,
                      overflowX: { xs: 'auto', md: 'visible' },
                      pb: 1,
                    }}
                  >
                    <Stepper
                      nonLinear
                      activeStep={step}
                      alternativeLabel
                      sx={{ minWidth: { xs: 680, md: 0 }, width: 1 }}
                    >
                      {FORM_STEPS.map((label, index) => (
                        <Step key={label} completed={index < step} sx={{ minWidth: { md: 0 } }}>
                          <StepButton
                            disabled={working}
                            onClick={() => state.move(index)}
                            sx={{
                              m: { md: 0 },
                              p: { md: 0 },
                              width: { md: 1 },
                            }}
                          >
                            {label}
                          </StepButton>
                        </Step>
                      ))}
                    </Stepper>
                  </Box>
                )}
                {state.notice && <Alert severity="error">{state.notice}</Alert>}
                {!readOnly && step === 0 && (
                  <Stack spacing={3}>
                    <Typography variant="subtitle1">Dados básicos</Typography>
                    <Alert severity="info">
                      Confira os dados atuais do aluno. Informe a altura em metros (ex.: 1,66).
                    </Alert>
                    <Grid container spacing={2.5}>
                      <Grid item xs={12}>
                        <TextField fullWidth disabled label="Aluno" value={customer?.name || ''} />
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        {input('assessmentDate', 'Data da avaliação', {
                          type: 'date',
                          required: true,
                          InputLabelProps: { shrink: true },
                        })}
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        {input('birthDate', 'Data de nascimento', {
                          type: 'date',
                          required: true,
                          InputLabelProps: { shrink: true },
                        })}
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        {input('equationSex', 'Sexo utilizado na equação', {
                          select: true,
                          required: true,
                          children: [
                            <MenuItem key="empty" value="">
                              Selecione
                            </MenuItem>,
                            <MenuItem key="male" value="male">
                              Masculino
                            </MenuItem>,
                            <MenuItem key="female" value="female">
                              Feminino
                            </MenuItem>,
                          ],
                        })}
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        {input('weightKg', 'Massa corporal', { unit: 'kg', required: true })}
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        {input('heightM', 'Altura', { unit: 'm', required: true })}
                      </Grid>
                    </Grid>
                  </Stack>
                )}
                {!readOnly && step === 1 && (
                  <Stack spacing={3}>
                    <Typography variant="subtitle1">Perimetria</Typography>
                    <Alert severity="info">
                      Preencha todas as perimetrias para finalizar a avaliação.
                    </Alert>
                    {measures(PERIMETRY_FIELDS, 'perimetry', 'cm')}
                  </Stack>
                )}
                {!readOnly && step === 2 && (
                  <Stack spacing={3}>
                    <Typography variant="subtitle1">Dobras cutâneas</Typography>
                    <Alert severity="info">
                      Coleta no lado direito. Faça duas leituras; se forem diferentes, faça uma
                      terceira e use a mediana. Registre somente o valor final. Todas as dobras
                      devem ser preenchidas.
                    </Alert>
                    {measures(SKINFOLD_FIELDS, 'skinfolds', 'mm')}
                  </Stack>
                )}
                {!readOnly && step === 3 && (
                  <Stack spacing={3}>
                    <Typography variant="subtitle1">Protocolo e resultados</Typography>
                    <Alert severity="info">
                      Na primeira avaliação, compare os protocolos e escolha um. As próximas
                      avaliações seguirão essa escolha enquanto ela for aplicável à faixa etária.
                    </Alert>
                    <TextField
                      select
                      fullWidth
                      label="Protocolo"
                      required
                      value={form.protocol}
                      disabled={working || locked}
                      onChange={(event) => state.change('protocol', event.target.value)}
                      error={!!errors.protocol}
                      helperText={
                        errors.protocol ||
                        (locked
                          ? 'Protocolo mantido conforme o histórico do aluno.'
                          : 'Escolha um protocolo aplicável antes de continuar.')
                      }
                    >
                      <MenuItem value="">Comparar protocolos aplicáveis</MenuItem>
                      {protocols
                        .filter((item) => item.active || protocolValue(item) === form.protocol)
                        .map((item) => (
                          <MenuItem
                            key={protocolValue(item)}
                            value={protocolValue(item)}
                            disabled={
                              !item.active ||
                              !item.variants.some(
                                (v) => v.equationSex === form.equationSex && v.usable,
                              )
                            }
                          >
                            {item.name}
                          </MenuItem>
                        ))}
                    </TextField>
                    {previewLoading && <LinearProgress aria-label="Calculando resultados" />}
                    {previewError && (
                      <Alert
                        severity="error"
                        action={
                          <Button color="inherit" onClick={state.retryPreview}>
                            Tentar novamente
                          </Button>
                        }
                      >
                        {previewError}
                      </Alert>
                    )}
                    {preview?.selection?.reason === 'previous-protocol-not-applicable' && (
                      <Alert severity="warning">
                        O protocolo anterior não se aplica à faixa etária atual. Escolha um novo
                        protocolo.
                      </Alert>
                    )}
                    {preview?.alternatives?.map((alternative) => {
                      const definition = protocols.find(
                        (item) => protocolValue(item) === protocolValue(alternative.protocol),
                      );
                      const fat = alternative.results?.bodyFatPercentage;
                      return (
                        <Card
                          variant="outlined"
                          sx={{ p: 2, boxShadow: 'none' }}
                          key={protocolValue(alternative.protocol)}
                        >
                          <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            justifyContent="space-between"
                            spacing={2}
                          >
                            <Box>
                              <Typography variant="subtitle2">
                                {definition?.name || alternative.protocol.code}
                              </Typography>
                              <Typography variant="body2">
                                Gordura corporal:{' '}
                                {fat?.status === 'ready'
                                  ? `${formatAssessmentNumber(fat.value)} %`
                                  : '—'}
                              </Typography>
                              {!alternative.canFinalize && (
                                <Typography variant="caption" color="text.secondary">
                                  {alternative.issues?.[0]?.message ||
                                    'Confira os dados e a aplicabilidade do protocolo.'}
                                </Typography>
                              )}
                            </Box>
                            <Button
                              disabled={working || !alternative.canFinalize}
                              onClick={() =>
                                state.change('protocol', protocolValue(alternative.protocol))
                              }
                            >
                              Usar protocolo
                            </Button>
                          </Stack>
                        </Card>
                      );
                    })}
                    <AssessmentResults results={preview?.results} />
                    {!!preview?.issues?.length && (
                      <Alert severity="warning">
                        <Stack spacing={0.5}>
                          {preview.issues.map((issue, index) => (
                            <Typography variant="body2" key={`${issue.field}-${index}`}>
                              {fieldLabel(issue.field)}: {issue.message}
                            </Typography>
                          ))}
                        </Stack>
                      </Alert>
                    )}
                    {!preview && !previewLoading && !previewError && (
                      <Alert severity="info">
                        Confira os campos preenchidos para calcular os resultados.
                      </Alert>
                    )}
                  </Stack>
                )}
                {!readOnly && step === 4 && (
                  <Stack spacing={3}>
                    <Typography variant="subtitle1">Interpretação e conclusão</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Todos os textos são opcionais e serão incluídos no PDF quando preenchidos.
                    </Typography>
                    {['notes', 'interpretation', 'conclusion'].map((key, index) => (
                      <Box key={key}>
                        {input(key, ['Observações', 'Interpretação', 'Conclusão'][index], {
                          multiline: true,
                          minRows: 4,
                          inputProps: { maxLength: 5000 },
                        })}
                        <Typography variant="caption" color="text.secondary">
                          {form[key].length}/5.000
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                )}
                {(readOnly || step === 5) && (
                  <Stack spacing={3}>
                    {!readOnly && (
                      <Alert severity="info">
                        Revise todas as informações abaixo. Após finalizar, os dados desta versão
                        ficarão consolidados. A publicação para o aluno será feita em uma ação
                        separada.
                      </Alert>
                    )}
                    {!readOnly && previewLoading && (
                      <LinearProgress aria-label="Validando avaliação" />
                    )}
                    {!readOnly && previewError && (
                      <Alert
                        severity="error"
                        action={<Button onClick={state.retryPreview}>Tentar novamente</Button>}
                      >
                        {previewError}
                      </Alert>
                    )}
                    <AssessmentReview
                      form={form}
                      customer={customer}
                      protocol={selected}
                      ageYears={readOnly ? record.ageYears : preview?.ageYears}
                      results={readOnly ? record.results : preview?.results}
                      onEdit={state.move}
                      readOnly={readOnly}
                    />
                  </Stack>
                )}
                <Divider />
                {readOnly ? (
                  <Stack spacing={2}>
                    <Alert severity={record.status === 'published' ? 'success' : 'info'}>
                      {record.status === 'published'
                        ? 'Avaliação disponível para o aluno.'
                        : 'Avaliação finalizada. Confira o PDF antes de publicar para o aluno.'}
                    </Alert>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                      {pdf?.status === 'ready' ? (
                        <Button
                          variant="outlined"
                          disabled={working}
                          onClick={openPdf}
                          startIcon={<Iconify icon="solar:document-text-bold" />}
                        >
                          Visualizar PDF
                        </Button>
                      ) : (
                        <Button
                          variant="outlined"
                          disabled={working || pdf?.status === 'pending'}
                          onClick={state.generatePdf}
                        >
                          {busy === 'pdf'
                            ? 'Gerando PDF...'
                            : pdf?.status === 'failed'
                            ? 'Tentar gerar PDF novamente'
                            : 'Gerar PDF'}
                        </Button>
                      )}
                      {pdf?.status === 'ready' && (
                        <Button
                          variant="outlined"
                          disabled={working || state.reopenPending}
                          onClick={state.regeneratePdf}
                          startIcon={<Iconify icon="solar:refresh-bold" />}
                        >
                          {busy === 'regenerate-pdf'
                            ? 'Regerando PDF...'
                            : state.regenerationPending
                            ? 'Continuar regeneração'
                            : 'Regerar PDF'}
                        </Button>
                      )}
                      {state.regenerationPending && state.regenerationDraftExists && (
                        <Button disabled={working} onClick={state.resumeRegeneration}>
                          Revisar versão em andamento
                        </Button>
                      )}
                      {pdf?.status === 'pending' && (
                        <Button disabled={working} onClick={state.refreshPdf}>
                          Atualizar status do PDF
                        </Button>
                      )}
                      {record.status !== 'published' && (
                        <Button
                          variant="contained"
                          disabled={
                            working ||
                            pdf?.status !== 'ready' ||
                            state.regenerationPending ||
                            state.reopenPending
                          }
                          onClick={state.publish}
                        >
                          {busy === 'publish' ? 'Publicando...' : 'Publicar para o aluno'}
                        </Button>
                      )}
                    </Stack>
                    {pdf?.status === 'ready' && (
                      <Typography variant="caption" color="text.secondary">
                        Regerar o PDF cria uma nova versão com os mesmos dados e o modelo atual. O
                        documento anterior é mantido no histórico. Publique a nova versão para
                        disponibilizá-la ao aluno.
                      </Typography>
                    )}
                  </Stack>
                ) : (
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2}
                    justifyContent="space-between"
                  >
                    <Button variant="outlined" disabled={working} onClick={state.saveDraft}>
                      {busy === 'save' ? 'Salvando...' : 'Salvar rascunho'}
                    </Button>
                    <Stack direction="row" spacing={2} justifyContent="flex-end">
                      <Button disabled={working || step === 0} onClick={() => state.move(step - 1)}>
                        Voltar
                      </Button>
                      {step === 5 ? (
                        <Button
                          variant="contained"
                          disabled={working || previewLoading || !preview?.canFinalize}
                          onClick={state.finalize}
                        >
                          {busy === 'finalize' ? 'Finalizando...' : 'Finalizar avaliação'}
                        </Button>
                      ) : (
                        <Button
                          variant="contained"
                          disabled={working}
                          onClick={() => state.move(step + 1)}
                        >
                          {step === 4 ? 'Revisar avaliação' : 'Continuar'}
                        </Button>
                      )}
                    </Stack>
                  </Stack>
                )}
              </Stack>
            </Card>
          </>
        )
      )}
      <Dialog
        fullWidth
        maxWidth="sm"
        open={editOpen}
        onClose={() => {
          if (!working) setEditOpen(false);
        }}
      >
        <DialogTitle>Editar avaliação</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Alert severity="info">
              A edição cria uma nova versão e mantém a avaliação anterior no histórico. Revise e
              finalize as alterações antes de gerar o novo PDF e publicar para o aluno.
            </Alert>
            {state.notice && <Alert severity="error">{state.notice}</Alert>}
            <TextField
              autoFocus
              fullWidth
              multiline
              minRows={3}
              required
              label="Motivo da edição"
              value={editReason}
              disabled={working || state.reopenPending}
              onChange={(event) => setEditReason(event.target.value)}
              inputProps={{ maxLength: 1000 }}
              helperText={
                state.reopenPending
                  ? 'Tente novamente para recuperar a solicitação de edição.'
                  : `${editReason.length}/1.000`
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button disabled={working} onClick={() => setEditOpen(false)}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            disabled={working || !editReason.trim()}
            onClick={async () => {
              if (await state.reopen(editReason)) setEditOpen(false);
            }}
          >
            {busy === 'reopen' ? 'Abrindo edição...' : 'Iniciar edição'}
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog fullWidth maxWidth="lg" open={!!pdfPreview} onClose={() => setPdfPreview(null)}>
        <DialogTitle>PDF da avaliação</DialogTitle>
        <DialogContent>
          <Box
            component="iframe"
            title="Prévia do PDF da avaliação antropométrica"
            src={pdfUrl ? `${pdfUrl}#toolbar=0` : undefined}
            sx={{ width: 1, height: '70vh', border: 0 }}
          />
        </DialogContent>
        <DialogActions>
          {canSharePdf && (
            <Button onClick={sharePdf} startIcon={<Iconify icon="solar:share-bold" />}>
              Compartilhar PDF
            </Button>
          )}
          <Button component="a" href={pdfUrl} download={pdfPreview?.file.name}>
            Baixar PDF
          </Button>
          <Button onClick={() => setPdfPreview(null)}>Fechar</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
