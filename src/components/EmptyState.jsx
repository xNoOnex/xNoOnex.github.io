export default function EmptyState({ message, hint }) {
  return (
    <div className="empty-state">
      <img
        className="empty-state-art"
        src="/gallery-empty.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
      />
      <p className="empty-state-msg">{message}</p>
      {hint && <p className="empty-state-hint">{hint}</p>}
    </div>
  );
}