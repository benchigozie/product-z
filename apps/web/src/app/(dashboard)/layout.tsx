import { cookies } from 'next/headers';
import { WorkspaceProvider, type Workspace } from '@/context/WorkspaceContext';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const raw = cookieStore.get('pz_workspace')?.value;
  const initialWorkspace: Workspace =
    raw === 'agent' || raw === 'landlord' || raw === 'personal'
      ? raw
      : 'personal';

  return (
    <WorkspaceProvider initialWorkspace={initialWorkspace}>
      {children}
    </WorkspaceProvider>
  );
}