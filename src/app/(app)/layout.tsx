import { AppNav } from "@/components/layout/AppNav";
import { demoUser, demoWorkspace } from "@/lib/demo";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AppNav workspace={demoWorkspace} user={demoUser} />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-12 pb-9">{children}</main>
    </>
  );
}
