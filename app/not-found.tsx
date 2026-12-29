import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" data-tone="paper" style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: "120px 24px" }}>
      <div style={{ textAlign: "center", maxWidth: "36ch" }}>
        <p className="quiet">404</p>
        <h1 style={{ fontSize: "clamp(42px, 8vw, 96px)", marginTop: 8 }}>Page not found</h1>
        <p className="quiet" style={{ marginTop: 16 }}>
          That link does not match a project or section on this portfolio.
        </p>
        <div style={{ marginTop: 28 }}>
          <Link className="btn" href="/">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
