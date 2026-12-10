import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { PageHeader, PageShell } from '@/shared/layout';
import { CardsGrid } from '../components/cards-grid';
import { CardModal } from '../components/card-modal';
import type { Card } from '../types/card.types';

export function CardsListPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);

  return (
    <PageShell>
      <PageHeader
        title="Card Management"
        description="Create and rename the cards used by your company."
        actions={<Button onClick={() => setIsCreateOpen(true)}>New card</Button>}
      />
      <CardsGrid onEdit={setEditingCard} />
      <CardModal open={isCreateOpen} onOpenChange={setIsCreateOpen} />
      <CardModal
        open={!!editingCard}
        onOpenChange={(open) => !open && setEditingCard(null)}
        card={editingCard}
      />
    </PageShell>
  );
}
