export { CommunicationCallDock } from './components/communication-call-dock';
export { CallAvatar } from './components/call-avatar';
export { useCallElapsed } from './hooks/use-call-elapsed';
export { useCallWorkspaceStore } from './store/call-workspace-store';
export {
  checkMicrophone,
  findIncomingOffer,
  requireMicrophone,
  ringExpiry,
} from './utils/call-offer';
export {
  callPhaseLabel,
  deriveCallPhase,
  elapsedLabel,
  initialsOf,
  isJoinableCall,
  isTerminalCall,
  type CallPhase,
} from './utils/call-state';
export {
  classifyMediaError,
  isShareCancelled,
  type CallMediaDevice,
  type CallMediaProblem,
} from './utils/media-error';
