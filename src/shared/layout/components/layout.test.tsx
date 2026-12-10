import { describe, expect, it } from 'bun:test';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { DetailPage } from './detail-page';
import { FilterBar } from './filter-bar';
import { FormPage } from './form-page';
import { FormSection } from './form-section';
import { ListPage } from './list-page';
import { PageError } from './page-error';
import { PageHeader } from './page-header';
import { ReportPage } from './report-page';

const render = (node: ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const noop = () => {};

describe('PageHeader', () => {
  it('renders the title as the page heading with back link, status and actions', () => {
    const html = render(
      <PageHeader
        title="Task T-1"
        description="Pick for order 42"
        back={{ to: '/inventory/tasks', label: 'Tasks' }}
        status={<span>Open</span>}
        actions={<button type="button">Start</button>}
      />,
    );
    expect(html).toContain('<h1');
    expect(html).toContain('Task T-1');
    expect(html).toContain('href="/inventory/tasks"');
    expect(html).toContain('Pick for order 42');
    expect(html).toContain('Open');
    expect(html).toContain('Start');
  });
});

describe('PageError', () => {
  it('shows the API message and a Retry button', () => {
    const html = render(
      <PageError
        error={{ status: 500, data: { message: 'Database unavailable' } }}
        onRetry={noop}
      />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain('Database unavailable');
    expect(html).toContain('Retry');
  });

  it('falls back to a generic message', () => {
    expect(render(<PageError error={undefined} />)).toContain('Please try again.');
  });
});

describe('FilterBar', () => {
  it('is a search landmark and offers Reset only when something is filtered', () => {
    const idle = render(
      <FilterBar
        search={{ value: '', onChange: noop, placeholder: 'Search tasks' }}
        onReset={noop}
      />,
    );
    expect(idle).toContain('role="search"');
    expect(idle).toContain('aria-label="Search tasks"');
    expect(idle).not.toContain('Reset');
    expect(render(<FilterBar onReset={noop} active />)).toContain('Reset');
  });
});

describe('ListPage', () => {
  it('places the header above the table and shows a page-level error', () => {
    const html = render(
      <ListPage
        title="Inventory tasks"
        actions={<a href="/new">New task</a>}
        error={{ message: 'Offline' }}
      >
        <table />
      </ListPage>,
    );
    expect(html.indexOf('Inventory tasks')).toBeLessThan(html.indexOf('<table'));
    expect(html).toContain('Offline');
  });
});

describe('DetailPage', () => {
  it('shows skeletons while loading and hides the summary', () => {
    const html = render(
      <DetailPage title="Task" loading summary={[{ label: 'Planned', value: 5 }]} />,
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).not.toContain('Planned');
  });

  it('renders the summary and tabs, or plain content for a single tab', () => {
    const tabs = [
      { value: 'details', label: 'Details', content: <p>Detail body</p> },
      { value: 'activity', label: 'Activity', content: <p>Activity body</p> },
    ];
    const html = render(
      <DetailPage title="Task" summary={[{ label: 'Planned', value: 5 }]} tabs={tabs} />,
    );
    expect(html).toContain('Planned');
    expect(html).toContain('role="tablist"');
    expect(render(<DetailPage title="Task" tabs={[tabs[0]!]} />)).not.toContain('role="tablist"');
  });
});

describe('FormPage', () => {
  it('wraps sections in a form with a fixed action bar', () => {
    const html = render(
      <FormPage
        title="New task"
        onSubmit={noop}
        footerActions={<button type="submit">Save</button>}
      >
        <FormSection title="Task">
          <input aria-label="Name" />
        </FormSection>
      </FormPage>,
    );
    expect(html).toContain('<form');
    expect(html).toContain('sticky bottom-0');
    expect(html).toContain('md:grid-cols-2');
  });

  it('replaces the form with the error when the record failed to load', () => {
    const html = render(
      <FormPage title="Edit task" error={{ message: 'Not found' }} footerActions={null}>
        <p>fields</p>
      </FormPage>,
    );
    expect(html).toContain('Not found');
    expect(html).not.toContain('fields');
  });
});

describe('ReportPage', () => {
  it('prompts to run before showing results', () => {
    const before = render(
      <ReportPage title="Shifts" filters={<p>params</p>} hasRun={false}>
        results
      </ReportPage>,
    );
    expect(before).toContain('run the report');
    expect(before).not.toContain('results');
    const after = render(
      <ReportPage
        title="Shifts"
        filters={<p>params</p>}
        hasRun
        summary={[{ label: 'Total', value: 3 }]}
      >
        results
      </ReportPage>,
    );
    expect(after).toContain('results');
    expect(after).toContain('Total');
  });
});
