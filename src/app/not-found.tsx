import Link from "next/link";
export default function NotFound() {
  return (
    <main className="container section">
      <p className="eyebrow">404</p>
      <h1>A different path awaits.</h1>
      <p>This page could not be found.</p>
      <Link href="/" className="button">
        Back to home
      </Link>
    </main>
  );
}
