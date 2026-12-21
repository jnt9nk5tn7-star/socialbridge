/** Pages of the website dissolve in for 180 ms ease-out, like the prototype's page transitions. */
export default function MarketingTemplate({ children }: { children: React.ReactNode }) {
  return <div className="web-page-in flex flex-1 flex-col">{children}</div>;
}
