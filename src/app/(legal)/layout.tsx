import "@/app/legal.css";

/**
 * Legal route group: intentionally has no marketing topbar or footer.
 * LegalShell provides the sidebar, right rail and shared legal footer.
 */
export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="legal-route">{children}</div>;
}
