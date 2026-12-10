import { Bell, CalendarDays, List, Plus, Settings } from 'lucide-react';
import { useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { MultiSelect } from '@/components/ui/multi-select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageError, PageHeader, PageShell } from '@/shared/layout';
import { CreateEditEventDialog } from '../create-edit-event-dialog';
import { SelectedDayEventsDialog } from '../selected-day-events-dialog';
import { useCommunicationEventsData } from '../hooks/use-communication-events-data';
import { useCommunicationEventForm } from '../hooks/use-communication-event-form';
import { CommunicationEventReminders } from './communication-event-reminders';
import { CommunicationEventParticipants } from './communication-event-participants';
import { CommunicationEventsCalendarTab } from './communication-events-calendar-tab';
import { CommunicationEventsListTab } from './communication-events-list-tab';

export function CommunicationEvents() {
  const data = useCommunicationEventsData();
  const form = useCommunicationEventForm({
    selectedDate: data.selectedDate,
    threads: data.threads,
    userOptions: data.userOptions,
    userById: data.userById,
    refetch: data.refetch,
  });

  const { setDismissedReminderEventIds } = data;
  const dismissReminder = useCallback(
    (messageId: string) => setDismissedReminderEventIds((prev) => [...prev, messageId]),
    [setDismissedReminderEventIds],
  );

  return (
    <PageShell>
      <PageHeader
        title="Events Calendar"
        description="Manage your meetings, calls, and other scheduled events with alarms."
        actions={
          <>
            <Button variant="outline" size="icon" aria-label="Calendar settings">
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="outline" className="relative">
              <Bell className="mr-2 h-4 w-4" />
              Reminders
              {data.reminderEvents.length ? (
                <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">
                  {data.reminderEvents.length}
                </span>
              ) : null}
            </Button>
            <Button onClick={() => form.openCreateDialog()}>
              <Plus className="mr-2 h-4 w-4" />
              Create Event
            </Button>
          </>
        }
      />
      {data.loadError ? (
        <PageError
          title="Events could not be loaded"
          error={data.loadError}
          onRetry={() => void data.refetch()}
        />
      ) : null}
      <CommunicationEventReminders events={data.reminderEvents} onDismiss={dismissReminder} />

      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">Filter by participants</p>
        <MultiSelect
          options={data.userOptions}
          value={data.participantFilterUserIds}
          onValueChange={data.setParticipantFilterUserIds}
          getLabel={(option) => option.fullname || option.email || 'Unknown user'}
          getValue={(option) => option.id}
          placeholder="All participants"
          searchPlaceholder="Search users..."
          emptyMessage="No users found."
        />
      </div>

      <Tabs
        value={data.view}
        onValueChange={(value) => data.setView(value as 'list' | 'calendar')}
        className="space-y-4"
      >
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="calendar">
            <CalendarDays className="mr-2 h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="list">
            <List className="mr-2 h-4 w-4" />
            List
          </TabsTrigger>
        </TabsList>

        <CommunicationEventsCalendarTab
          activeMonth={data.activeMonth}
          setActiveMonth={data.setActiveMonth}
          monthDays={data.monthDays}
          eventsByDay={data.eventsByDay}
          selectedDate={data.selectedDate}
          setSelectedDate={data.setSelectedDate}
          setIsDayDialogOpen={data.setIsDayDialogOpen}
          selectedDayMeetings={data.selectedDayMeetings}
        />

        <CommunicationEventsListTab
          search={data.search}
          setSearch={data.setSearch}
          typeFilter={data.typeFilter}
          setTypeFilter={data.setTypeFilter}
          statusFilter={data.statusFilter}
          setStatusFilter={data.setStatusFilter}
          fromDate={data.fromDate}
          setFromDate={data.setFromDate}
          toDate={data.toDate}
          setToDate={data.setToDate}
          isLoading={data.isLoading}
          filteredEvents={data.filteredEvents}
          groupedListEvents={data.groupedListEvents}
          userById={data.userById}
          onEditEvent={form.openEditDialog}
          onDeleteEvent={(event) => {
            void form.onDeleteEvent(event);
          }}
          isDeletingEvent={form.isDeletingEvent}
        />
      </Tabs>

      <SelectedDayEventsDialog
        open={data.isDayDialogOpen}
        onOpenChange={data.setIsDayDialogOpen}
        title={data.selectedDayTitle}
        selectedDate={data.selectedDate}
        selectedDayMeetings={data.selectedDayMeetings}
        groupedSelectedDayMeetings={data.groupedSelectedDayMeetings}
        participantDisplay={(event) => (
          <CommunicationEventParticipants event={event} userById={data.userById} />
        )}
        onEditEvent={form.openEditDialog}
        onDeleteEvent={form.onDeleteEvent}
        isDeletingEvent={form.isDeletingEvent}
        onCreateEvent={form.openCreateDialog}
      />

      <CreateEditEventDialog
        open={form.isCreateDialogOpen}
        onOpenChange={form.setIsCreateDialogOpen}
        editingEventMessageId={form.editingEventMessageId}
        eventTitle={form.eventTitle}
        onEventTitleChange={form.setEventTitle}
        eventType={form.eventType}
        onEventTypeChange={form.setEventType}
        eventStartsAt={form.eventStartsAt}
        onEventStartsAtChange={form.setEventStartsAt}
        eventThreadId={form.eventThreadId}
        onEventThreadIdChange={form.setEventThreadId}
        threads={data.threads}
        eventLink={form.eventLink}
        onEventLinkChange={form.setEventLink}
        userOptions={data.userOptions}
        eventParticipantUserIds={form.eventParticipantUserIds}
        onEventParticipantUserIdsChange={form.setEventParticipantUserIds}
        eventReminderMinutes={form.eventReminderMinutes}
        onEventReminderMinutesChange={form.setEventReminderMinutes}
        eventDescription={form.eventDescription}
        onEventDescriptionChange={form.setEventDescription}
        onSubmit={() => void form.submitCreateEvent()}
        isCreatingEvent={form.isCreatingEvent}
        isUpdatingEvent={form.isUpdatingEvent}
      />
    </PageShell>
  );
}
