'use client';

import { AppShell } from '@/components/AppShell';
import { LoginView } from '@/components/LoginView';
import { OverviewDashboard } from '@/components/OverviewDashboard';
import { useInventory } from '@/context/InventoryContext';

export default function HomePage() {
  const { user, isLoadingAuth } = useInventory();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-[#101828] p-8 max-w-7xl mx-auto space-y-6">
        <div className="h-10 w-64 rounded-lg bg-[#344861] skeleton-loader" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-[#344861] skeleton-loader" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-[#344861] skeleton-loader" />
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  return (
    <AppShell>
      <OverviewDashboard />
    </AppShell>
  );
}
