import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 text-center">
      <div className="max-w-md">
        <p className="eyebrow">Page not found</p>
        <h1 className="mt-5 text-5xl font-light">This page could not be found.</h1>
        <p className="prose-memorial mt-5">The link may be incomplete, or the page may have moved.</p>
        <Link href="/" className="btn btn-primary mt-8">Return to the memorial</Link>
      </div>
    </main>
  );
}
