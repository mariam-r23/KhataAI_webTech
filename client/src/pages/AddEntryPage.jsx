import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useRecorder } from '../hooks/useRecorder.js';
import { limitMessage } from '../utils/limits.js';
import useSpeaker from '../hooks/useSpeaker.js';
import SpeakControls from '../components/SpeakControls.jsx';
import { rs } from '../utils/format.js';
import EntryRow, { draftIsValid, draftToPayload, toDraft } from '../components/EntryRow.jsx';
import Icon from '../components/Icon.jsx';
import { PageHeader } from '../components/ui.jsx';
const TABS = [
  ['photo', 'camera', 'Photo'],
  ['voice', 'mic', 'Voice'],
  ['manual', 'pencil', 'Type it'],
];
export default function AddEntryPage() {
  const [tab, setTab] = useState('photo');
  const navigate = useNavigate();
  const toast = useToast();
  const { data: custData } = useFetch(() => api.customers());
  const { data: status } = useFetch(() => api.aiStatus());
  const names = (custData?.customers ?? []).map((c) => c.name);
  const done = (message, warnings = []) => {
    toast(message);
    warnings.forEach((w) => toast(limitMessage(w), 'warning'));
    navigate('/');
  };
  return (
    <>
      {' '}
      <PageHeader
        title="Add entries"
        subtitle="Photograph your khata, speak, or type. You always review before anything is saved."
        actions={
          status?.mock && (
            <span
              className="pill pill--warn"
              title="No AI key configured: results are simulated for the demo"
            >
              Demo mode · AI simulated
            </span>
          )
        }
      />{' '}
      <div className="tabs" role="tablist">
        {' '}
        {TABS.map(([key, icon, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`tabs__tab ${tab === key ? 'is-active' : ''}`}
            onClick={() => setTab(key)}
          >
            {' '}
            <Icon name={icon} size={18} /> {label}{' '}
          </button>
        ))}{' '}
      </div>{' '}
      <div className="card-panel">
        {' '}
        {tab === 'photo' && <PhotoTab names={names} onSaved={done} />}{' '}
        {tab === 'voice' && <VoiceTab names={names} onSaved={done} />}{' '}
        {tab === 'manual' && <ManualTab names={names} onSaved={done} />}{' '}
      </div>{' '}
    </>
  );
}
/* ---------------------------------------------------------------- Photo */ function PhotoTab({
  names,
  onSaved,
}) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [rows, setRows] = useState(null); // null = nothing read yet
  const [sample, setSample] = useState(false); // true when the rows are simulated
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function read() {
    setBusy(true);
    setError('');
    setRows(null);
    try {
      const { transactions, engine } = await api.aiPhoto(await shrinkPhoto(file));
      setSample(engine === 'mock');
      setRows(transactions.map(toDraft));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const valid = rows?.filter(draftIsValid) ?? [];
  async function save() {
    setBusy(true);
    setError('');
    try {
      const r = await api.addBulk({ source: 'photo', entries: valid.map(draftToPayload) });
      onSaved(`${valid.length} entr${valid.length === 1 ? 'y' : 'ies'} saved to your khata`, r.warnings);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <div className="row g-4">
      {' '}
      <div className="col-12 col-lg-5">
        {' '}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setRows(null);
          }}
        />{' '}
        {preview ? (
          <img src={preview} alt="Selected khata page" className="photo-preview" />
        ) : (
          <button type="button" className="dropzone" onClick={() => inputRef.current.click()}>
            {' '}
            <Icon name="camera" size={34} /> <strong>Take or choose a photo</strong>{' '}
            <span>A clear, well-lit photo of one khata page works best.</span>{' '}
          </button>
        )}{' '}
        {file && (
          <div className="d-flex gap-2 mt-3">
            {' '}
            <button
              className="btn btn-primary flex-grow-1 d-inline-flex justify-content-center align-items-center gap-2"
              onClick={read}
              disabled={busy}
            >
              {' '}
              <Icon name="sparkle" size={18} />{' '}
              {busy && !rows ? 'Reading handwriting…' : rows ? 'Read again' : 'Read this page'}{' '}
            </button>{' '}
            <button className="btn btn-light" onClick={() => inputRef.current.click()} disabled={busy}>
              Change
            </button>{' '}
          </div>
        )}{' '}
      </div>{' '}
      <div className="col-12 col-lg-7">
        {' '}
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}{' '}
        {!rows && !busy && !error && (
          <p className="text-secondary mb-0">The entries we find will appear here for you to check.</p>
        )}{' '}
        {busy && !rows && (
          <div className="skeleton-stack" aria-busy="true">
            <div />
            <div />
            <div />
          </div>
        )}{' '}
        {rows && sample && (
          <p className="pill pill--warn">Sample entries, not from your photo. Do not save them.</p>
        )}
        {rows && (
          <>
            {' '}
            <h2 className="card-panel__title">
              {rows.length} entr{rows.length === 1 ? 'y' : 'ies'} found. Check them.
            </h2>{' '}
            {rows.map((r, i) => (
              <EntryRow
                key={i}
                idPrefix={`photo-${i}`}
                row={r}
                customerNames={names}
                onChange={(next) => setRows(rows.map((x, j) => (j === i ? next : x)))}
                onRemove={() => setRows(rows.filter((_, j) => j !== i))}
              />
            ))}{' '}
            <button
              className="btn btn-primary btn-lg w-100 mt-2"
              onClick={save}
              disabled={busy || valid.length === 0}
            >
              {' '}
              {busy ? 'Saving…' : `Save ${valid.length} entr${valid.length === 1 ? 'y' : 'ies'}`}{' '}
            </button>{' '}
            {valid.length < rows.length && (
              <p className="small text-danger mt-2 mb-0">Entries missing a name or amount are skipped.</p>
            )}{' '}
          </>
        )}{' '}
      </div>{' '}
    </div>
  );
}
/* ---------------------------------------------------------------- Voice */
/** Smaller photos upload and read faster, and stay under the server's size limit. */
async function shrinkPhoto(file) {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85));
    return new File([blob], 'page.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

function VoiceTab({ names, onSaved }) {
  const toast = useToast();
  const [mode, setMode] = useState('urdu');
  const speaker = useSpeaker();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null); // { transcript, draft, stock_item }
  const [alsoFlag, setAlsoFlag] = useState(true);
  const [saving, setSaving] = useState(false);
  const rec = useRecorder(async (file) => {
    setProcessing(true);
    setError('');
    setResult(null);
    try {
      const r = await api.aiVoice(file, mode);
      setResult({
        transcript: r.transcript,
        draft: r.transaction ? toDraft(r.transaction) : null,
        stock_item: r.stock_item,
        engine: r.engine,
        needs_check: r.needs_check,
      });
      setAlsoFlag(true);
      if (r.read_back) {
        setResult((prev) => ({ ...prev, read_back: r.read_back }));
        speakBack(r.read_back);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  });
  function speakBack(rb) {
    if (mode === 'english') speaker.speak(rb.english, { kind: 'english' });
    else speaker.speak(rb.urdu, { kind: 'urdu', fallback: rb.roman_urdu });
  }
  async function save() {
    speaker.stop();
    setSaving(true);
    try {
      let warn = [];
      if (result.draft) {
        const r = await api.addTransaction({
          ...draftToPayload(result.draft),
          customer_name: result.draft.customer_name.trim(),
          source: 'voice',
        });
        if (r.warning) warn = [r.warning];
      }
      if (result.stock_item && alsoFlag) await api.addStock(result.stock_item);
      onSaved('Saved from your voice entry', warn);
    } catch (err) {
      toast(err.message, 'danger');
      setSaving(false);
    }
  }
  const recording = rec.status === 'recording';
  return (
    <div className="voice">
      {' '}
      <div className="seg mb-4" role="group" aria-label="Spoken language">
        {' '}
        <button
          className={`seg__btn ${mode === 'urdu' ? 'is-active' : ''}`}
          onClick={() => setMode('urdu')}
          disabled={recording || processing}
        >
          اردو / Roman Urdu
        </button>{' '}
        <button
          className={`seg__btn ${mode === 'english' ? 'is-active' : ''}`}
          onClick={() => setMode('english')}
          disabled={recording || processing}
        >
          English
        </button>{' '}
      </div>{' '}
      <button
        className={`mic ${recording ? 'is-recording' : ''}`}
        onClick={recording ? rec.stop : rec.start}
        disabled={processing}
        aria-label={recording ? 'Stop recording' : 'Start recording'}
      >
        {' '}
        <Icon name={recording ? 'stop' : 'mic'} size={36} />{' '}
      </button>{' '}
      <p className="mic__hint">
        {' '}
        {processing
          ? 'Listening to what you said…'
          : recording
            ? `Recording… ${rec.seconds}s. Tap to stop.`
            : 'Tap and say, for example: “Aslam ko paanch sau ka udhaar diya”'}{' '}
      </p>{' '}
      {(rec.error || error) && (
        <div className="alert alert-danger text-start" role="alert">
          {rec.error || error}
        </div>
      )}{' '}
      {result && (
        <div className="voice__result text-start">
          {' '}
          {result.engine?.stt === 'mock' && (
            <p className="pill pill--warn">Sample data, not from your voice. Do not save it.</p>
          )}
          <p className="transcript">
            <Icon name="speaker" size={16} /> “{result.transcript}”
          </p>{' '}
          {result.read_back && (
            <div className="mb-3">
              <SpeakControls speaker={speaker} onListen={() => speakBack(result.read_back)} label="Hear it again" />
            </div>
          )}
          {result.needs_check && (
            <p className="pill pill--warn">We only caught part of that. Fill in or fix the fields below.</p>
          )}
          {result.draft ? (
            <>
              {' '}
              <p className="fw-semibold mb-2">
                Did we get that right? {rs(result.draft.amount || 0)}{' '}
                {result.draft.type === 'credit' ? 'udhaar to' : 'received from'} {result.draft.customer_name}
              </p>{' '}
              <EntryRow
                idPrefix="voice"
                row={result.draft}
                customerNames={names}
                onChange={(draft) => setResult({ ...result, draft })}
              />{' '}
            </>
          ) : (
            <p className="text-secondary">No ledger entry in that recording, only a stock mention.</p>
          )}{' '}
          {result.stock_item && (
            <label className="form-check d-flex align-items-center gap-2 my-3">
              {' '}
              <input
                className="form-check-input mt-0"
                type="checkbox"
                checked={alsoFlag}
                onChange={(e) => setAlsoFlag(e.target.checked)}
              />{' '}
              <span className="form-check-label">
                Also flag <b>{result.stock_item}</b> as running low
              </span>{' '}
            </label>
          )}{' '}
          <div className="d-flex gap-2">
            {' '}
            <button
              className="btn btn-primary flex-grow-1"
              onClick={save}
              disabled={saving || (result.draft ? !draftIsValid(result.draft) : !alsoFlag)}
            >
              {saving ? 'Saving…' : 'Yes, save it'}
            </button>{' '}
            <button className="btn btn-light" onClick={() => setResult(null)}>
              Discard
            </button>{' '}
          </div>{' '}
        </div>
      )}{' '}
    </div>
  );
}
/* --------------------------------------------------------------- Manual */ function ManualTab({
  names,
  onSaved,
}) {
  const [row, setRow] = useState({ customer_name: '', amount: '', type: 'credit', item: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await api.addTransaction({ ...draftToPayload(row), source: 'manual' });
      onSaved('Entry saved', r.warning ? [r.warning] : []);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save}>
      {' '}
      <EntryRow idPrefix="manual" row={row} customerNames={names} onChange={setRow} />{' '}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}{' '}
      <button className="btn btn-primary btn-lg w-100" disabled={busy || !draftIsValid(row)}>
        {busy ? 'Saving…' : 'Save entry'}
      </button>{' '}
    </form>
  );
}
