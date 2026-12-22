import Icon from './Icon.jsx';

/** Listen / Pause / Resume / Stop buttons driven by useSpeaker(). */
export default function SpeakControls({ speaker, onListen, label = 'Listen' }) {
  const { state, notice, pause, resume, stop } = speaker;
  return (
    <div>
      <div className="d-flex flex-wrap align-items-center gap-2">
        {state === 'idle' && (
          <button type="button" className="btn btn-outline-primary d-inline-flex align-items-center gap-2" onClick={onListen}>
            <Icon name="speaker" size={18} /> {label}
          </button>
        )}
        {state === 'speaking' && (
          <button type="button" className="btn btn-outline-primary d-inline-flex align-items-center gap-2" onClick={pause} aria-label="Pause">
            <span className="speaking-bars" aria-hidden="true"><i /><i /><i /></span> Pause
          </button>
        )}
        {state === 'paused' && (
          <button type="button" className="btn btn-primary d-inline-flex align-items-center gap-2" onClick={resume} aria-label="Resume">
            <Icon name="speaker" size={18} /> Resume
          </button>
        )}
        {state !== 'idle' && (
          <button type="button" className="btn btn-outline-secondary" onClick={stop} aria-label="Stop">
            Stop
          </button>
        )}
      </div>
      {notice && <p className="small text-muted mt-2 mb-0" role="status">{notice}</p>}
    </div>
  );
}
