import { Link } from 'react-router-dom';
import { MessagesSquare, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Empty conversation pane, as in the Dodo Workplace. */
export function CommunicationChatWelcome() {
  return (
    <section className="bg-chat-canvas flex min-h-0 flex-1 items-center justify-center p-6 text-center">
      <div className="max-w-sm space-y-3">
        <span className="bg-chat-panel text-primary shadow-bubble mx-auto flex size-16 items-center justify-center rounded-full">
          <MessagesSquare className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold">Choose a conversation</h1>
        <p className="text-muted-foreground text-sm">
          Open a colleague or group to read and send messages.
        </p>
        <Button asChild variant="outline">
          <Link to="/communication/chat/create?target=group">
            <Users className="size-4" />
            New group
          </Link>
        </Button>
      </div>
    </section>
  );
}
