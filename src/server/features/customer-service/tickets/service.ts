import { db } from '@/db/config';
import { createTicketWithAttachments } from './attachments';
import type {
  CustomerServiceTicketsCreateInput,
  CustomerServiceTicketsItem,
  CustomerServiceTicketsListInput,
} from './dto';
import { createCustomerServiceTicketsRepo, listCustomerServiceTicketsRepo } from './repository';
import { BadRequest } from '@/server/utils/http-error';

export async function listCustomerServiceTicketsSvc(
  input: CustomerServiceTicketsListInput,
): Promise<CustomerServiceTicketsItem[]> {
  return listCustomerServiceTicketsRepo(input);
}

export async function createCustomerServiceTicketsSvc(
  input: CustomerServiceTicketsCreateInput,
): Promise<CustomerServiceTicketsItem> {
  if (
    !input.subject?.trim() &&
    !input.description?.trim() &&
    !input.trackingCode &&
    !input.bookingCode &&
    !input.attachments?.length
  ) {
    throw BadRequest('Provide a ticket detail or attachment');
  }
  return input.attachments?.length
    ? createTicketWithAttachments(input, input.attachments)
    : db.transaction((tx) => createCustomerServiceTicketsRepo(input, tx));
}
