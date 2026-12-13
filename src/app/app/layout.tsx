import { DesktopScroll } from "@/components/desktop-scroll";
import { OfflineProvider } from "@/components/offline-provider";
import { TabBar } from "@/components/tab-bar";
import { getParticipant } from "@/lib/session";

export const dynamic = "force-dynamic";
// AI calls (quick check, tips, crew ideas) run inside server actions on these pages.
export const maxDuration = 60;

// Phone frame: full screen on a phone, a centred device on a laptop (for the pitch). `framed:` means a
// computer with a mouse or trackpad (globals.css), so a phone held sideways or a tablet stays full screen.
// On a laptop the frame is never taller than the window, so the tab bar stays on screen without scrolling
// the page; DesktopScroll lets the wheel and scroll keys move the frame from anywhere in the window.
export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const me = await getParticipant();
  return (
    <div className="min-h-dvh bg-black framed:py-6">
      <div id="app-frame" className="grain relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-bg framed:h-[min(880px,calc(100dvh-3rem))] framed:min-h-0 framed:overflow-hidden framed:rounded-[44px] framed:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_40px_120px_-30px_rgb(0_255_0/0.25)]">
        <OfflineProvider tracking={Boolean(me?.tracking)} signedIn={Boolean(me)}>
          <main id="app-scroll" className="no-scrollbar flex-1 overflow-y-auto pb-28">
            {children}
          </main>
          <TabBar />
          <DesktopScroll />
        </OfflineProvider>
      </div>
    </div>
  );
}
