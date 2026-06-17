export default function SetupScreen() {
  return (
    <div className="auth-screen">
      <div className="auth-card setup-card">
        <div className="auth-logo">⚙️</div>
        <h1>Almost there</h1>
        <p className="auth-sub">
          This app needs a free Supabase backend to sync your tasks. Add your
          keys, then restart the dev server.
        </p>
        <ol className="setup-steps">
          <li>
            Create a free project at <code>supabase.com</code>
          </li>
          <li>
            Run the SQL in <code>supabase/schema.sql</code> (SQL Editor → paste →
            Run)
          </li>
          <li>
            Copy <code>.env.example</code> to <code>.env</code> and fill in your
            Project URL and anon key (Settings → API)
          </li>
          <li>
            Restart <code>npm run dev</code>
          </li>
        </ol>
        <p className="auth-sub">Full walkthrough is in the README.</p>
      </div>
    </div>
  );
}
