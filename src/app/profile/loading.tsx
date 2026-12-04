export default function ProfileLoading() {
  return (
    <div className="editorial-page" aria-busy="true" aria-live="polite">
      <p className="editorial-eyebrow">Account & preferences</p>
      <h1 className="editorial-title">Loading your account…</h1>
      <p className="mt-5 text-base text-slate-500">
        Fetching your saved profile.
      </p>
    </div>
  );
}
