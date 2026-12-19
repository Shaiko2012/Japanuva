/** Re-mounts on every navigation, so each page fades in instead of appearing at once. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
