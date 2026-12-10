import { useSearchParams } from 'react-router-dom';
import { NewGroupPage } from '../../group-chat';
import { CommunicationChatCreateFields } from './communication-chat-create-page';

export function CommunicationChatCreatePage() {
  const [search] = useSearchParams();
  return search.get('target') === 'group' || search.get('threadType') === 'group' ? (
    <NewGroupPage />
  ) : (
    <CommunicationChatCreateFields />
  );
}
