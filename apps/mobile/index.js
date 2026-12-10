import 'react-native-gesture-handler';
import './src/lib/polyfills';
import { registerGlobals } from '@livekit/react-native';
import notifee from '@notifee/react-native';
import { AppRegistry } from 'react-native';
import { registerBackgroundMessageHandler } from './src/features/push/services/background-handler';
import { handleCallNotificationEvent } from './src/features/communication/calls/services/call-notification-actions';
import { registerCallForegroundService } from './src/features/communication/calls/services/call-notifications';
import App from './src/app';
import { name as appName } from './app.json';

// Firebase Messaging needs its background handler set before the app starts (also when it is
// started in the background by a push). Does nothing when push is not set up.
registerBackgroundMessageHandler();

// Call notifications: Decline works without opening the app, and the ongoing-call service keeps
// the microphone running in the background. Both must be set before the app starts.
notifee.onBackgroundEvent(handleCallNotificationEvent);
registerCallForegroundService();

// LiveKit calls: WebRTC and the web APIs livekit-client needs (TextDecoder and others), set up
// once before any call code loads.
registerGlobals();

AppRegistry.registerComponent(appName, () => App);
