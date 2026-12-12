'use client';

import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from 'react';

export type Workspace = 'personal' | 'agent' | 'landlord';

type WorkspaceContextValue = {
  workspace: Workspace;
  setWorkspace: (workspace: Workspace) => void;
};

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export function WorkspaceProvider({
  children,
  initialWorkspace,
}: {
  children: ReactNode;
  initialWorkspace: Workspace;
}) {
  const [workspace, setWorkspaceState] = useState<Workspace>(initialWorkspace);

  function setWorkspace(next: Workspace) {
    setWorkspaceState(next);
    // Persist to cookie so the server reads it on next render (no flash)
    if (typeof document !== 'undefined') {
      document.cookie = `pz_workspace=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    }
  }

  return (
    <WorkspaceContext.Provider value={{ workspace, setWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider');
  }
  return context;
}