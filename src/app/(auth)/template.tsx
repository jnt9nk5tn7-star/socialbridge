/** Sign-in screens dissolve in for 180 ms ease-out, like the prototype's page transitions. */
export default function AuthTemplate({ children }: { children: React.ReactNode }) {
  return <div className="web-page-in">{children}</div>;
}
