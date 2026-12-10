import { create } from 'zustand';

/** `withVideo` turns the camera on once connected (Answer with video); calls otherwise start with it off. */
type OpenCall = { callId: string; autoJoin?: boolean; answerKey?: string; withVideo?: boolean };
type CallWorkspaceState = {
  active: OpenCall | null;
  minimized: boolean;
  open: (call: OpenCall) => void;
  minimize: (value: boolean) => void;
  close: () => void;
};

export const useCallWorkspaceStore = create<CallWorkspaceState>((set) => ({
  active: null,
  minimized: false,
  open: (call) =>
    set((state) => {
      if (state.active && state.active.callId !== call.callId) return state;
      return { active: state.active ?? call, minimized: false };
    }),
  minimize: (minimized) => set({ minimized }),
  close: () => set({ active: null, minimized: false }),
}));
