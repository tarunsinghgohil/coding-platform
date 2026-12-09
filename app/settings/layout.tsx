import { PageContainer } from '@/components/app-shell/client-gate';
import { SettingsNav } from '@/features/settings/settings-nav';

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer className="max-w-5xl">
      <h1 className="text-[22px] font-semibold tracking-tight sm:text-[24px]">Settings</h1>
      <SettingsNav />
      {children}
    </PageContainer>
  );
}
