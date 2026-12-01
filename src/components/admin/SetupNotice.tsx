export function SetupNotice() {
  return (
    <div className="paper mx-auto max-w-xl border border-sand-deep p-8 sm:p-10">
      <p className="eyebrow">Setup required</p>
      <h1 className="mt-4 text-3xl">Connect Supabase to enable the dashboard</h1>
      <p className="mt-4 text-sm leading-relaxed text-earth">
        The public website is running with its default content, but tributes, photographs and editing need a
        database. Add these environment variables and redeploy:
      </p>
      <pre className="mt-5 overflow-x-auto rounded bg-charcoal p-4 text-xs leading-relaxed text-ivory">
{`NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SITE_URL=`}
      </pre>
      <p className="mt-5 text-sm leading-relaxed text-earth">
        Then run the database migration and create your administrator account. Full steps are in the
        project&apos;s README under “Setup”.
      </p>
    </div>
  );
}
