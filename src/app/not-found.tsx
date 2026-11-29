/** The 404 page. */
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="home">
      <h1>Page not found</h1>
      <p>That page doesn&apos;t exist.</p>
      <Link href="/" className="btn btn-primary">
        Back to Saans
      </Link>
    </div>
  );
}
