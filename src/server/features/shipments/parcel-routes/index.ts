import { Elysia } from 'elysia';
import { routes as routes0 } from './queues';
import { routes as routes1 } from './queries';
import { routes as routes2 } from './mutations';
import { routes as routes3 } from './reconciliation';
import { routes as routes4 } from './call-outcomes';
import { routes as routes5 } from './delivery-actions';
import { routes as routes6 } from './receiving';
import { routes as routes7 } from './payments-and-shelf';
import { customerCorrectionRoutes } from '../customer-corrections';
import { parcelHandoverNoteRoutes } from '../handover-note';
import { parcelReceivingOfficeRoutes } from '../parcel-receiving-office';
import { parcelDestinationChangeRoutes } from '../parcel-destination-change';
import { receiverOtpExceptionRoutes } from '../../parcel-receiver-otp/exception.routes';
import { senderReturnRoutes } from '../sender-returns';
export const parcelsRoutes = new Elysia({ name: 'parcels' })
  .use(customerCorrectionRoutes)
  .use(parcelHandoverNoteRoutes)
  .use(parcelReceivingOfficeRoutes)
  .use(parcelDestinationChangeRoutes)
  .use(receiverOtpExceptionRoutes)
  .use(senderReturnRoutes)
  .use(routes0)
  .use(routes1)
  .use(routes2)
  .use(routes3)
  .use(routes4)
  .use(routes5)
  .use(routes6)
  .use(routes7);
