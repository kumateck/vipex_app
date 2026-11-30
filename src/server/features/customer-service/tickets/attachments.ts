import { createId } from '@paralleldrive/cuid2';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db/config';
import { csTickets } from '@/db/schemas';
import { NotFound } from '@/server/utils/http-error';
import {
  deleteStoredObject,
  getStoredObjectResponse,
  uploadImageDataUrl,
} from '@/server/services/storage/minio';
import { createUploadRepo, getUploadRepo, listUploadsRepo } from '../../uploads/repository';
import type { CustomerServiceTicketsCreateInput } from './dto';
import { createCustomerServiceTicketsRepo } from './repository';
import {
  TICKET_ATTACHMENT_MODEL,
  type TicketAttachmentInput,
  validateTicketAttachments,
} from './attachment-rules';

const attachmentUrl = (ticketId: string, attachmentId: string) =>
  `/v1/customer-service/tickets/${ticketId}/attachments/${attachmentId}`;

export async function createTicketWithAttachments(
  input: CustomerServiceTicketsCreateInput,
  attachments: TicketAttachmentInput[],
) {
  validateTicketAttachments(attachments);
  const id = createId();
  const staged: Array<{
    id: string;
    fileName: string;
    stored: Awaited<ReturnType<typeof uploadImageDataUrl>>;
  }> = [];
  try {
    for (const attachment of attachments) {
      const stored = await uploadImageDataUrl({
        folder: `${TICKET_ATTACHMENT_MODEL}-${id}`,
        fileName: attachment.fileName,
        dataUrl: attachment.dataUrl,
        private: true,
      });
      staged.push({ id: createId(), fileName: attachment.fileName, stored });
    }
    return await db.transaction(async (tx) => {
      const ticket = await createCustomerServiceTicketsRepo(input, tx, id);
      for (const { id: attachmentId, fileName, stored } of staged) {
        await createUploadRepo(
          {
            id: attachmentId,
            companyId: input.companyId,
            modelType: TICKET_ATTACHMENT_MODEL,
            modelId: id,
            fileName,
            contentType: stored.contentType,
            objectKey: stored.key,
            fileUrl: attachmentUrl(id, attachmentId),
            sizeBytes: stored.size,
            uploadedBy: input.userId,
          },
          tx,
        );
      }
      return ticket;
    });
  } catch (error) {
    await Promise.allSettled(staged.map(({ stored }) => deleteStoredObject(stored.key)));
    throw error;
  }
}

async function assertTicketScope(companyId: string, id: string) {
  const [ticket] = await db
    .select({ id: csTickets.id })
    .from(csTickets)
    .where(
      and(eq(csTickets.companyId, companyId), eq(csTickets.id, id), eq(csTickets.isDeleted, false)),
    )
    .limit(1);
  if (!ticket) throw NotFound('Complaint ticket not found');
}

export async function listTicketAttachments(companyId: string, id: string) {
  await assertTicketScope(companyId, id);
  const rows = await listUploadsRepo({
    companyId,
    modelType: TICKET_ATTACHMENT_MODEL,
    modelId: id,
  });
  return rows.map(({ id, fileName, contentType, sizeBytes, fileUrl }) => ({
    id,
    fileName,
    contentType,
    sizeBytes,
    url: fileUrl,
  }));
}

export async function getTicketAttachment(
  companyId: string,
  ticketId: string,
  attachmentId: string,
) {
  await assertTicketScope(companyId, ticketId);
  const row = await getUploadRepo(attachmentId, companyId);
  if (!row || row.modelType !== TICKET_ATTACHMENT_MODEL || row.modelId !== ticketId)
    throw NotFound('Complaint attachment not found');
  const response = await getStoredObjectResponse(row.objectKey, {
    contentType: row.contentType,
    cacheControl: 'private, no-store',
  });
  const headers = new Headers(response.headers);
  headers.set('x-content-type-options', 'nosniff');
  return new Response(response.body, { status: response.status, headers });
}
