import { describe, expect, it } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ContextMenu, ContextMenuTrigger } from './context-menu';
import { RadioGroup, RadioGroupItem } from './radio-group';
import { Slider } from './slider';
import { Switch } from './switch';

describe('ORYX controls', () => {
  it('renders a labelled switch with its slot', () => {
    const html = renderToStaticMarkup(<Switch aria-label="Notifications" defaultChecked />);
    expect(html).toContain('data-slot="switch"');
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
  });

  it('renders radio items inside a radio group', () => {
    const html = renderToStaticMarkup(
      <RadioGroup defaultValue="a" aria-label="Mode">
        <RadioGroupItem value="a" aria-label="A" />
        <RadioGroupItem value="b" aria-label="B" />
      </RadioGroup>,
    );
    expect(html).toContain('role="radiogroup"');
    expect(html.match(/role="radio"/g)).toHaveLength(2);
  });

  it('renders a slider with a thumb per value', () => {
    const html = renderToStaticMarkup(<Slider defaultValue={[20, 80]} aria-label="Range" />);
    expect(html).toContain('data-slot="slider"');
    expect(html.match(/data-slot="slider-thumb"/g)).toHaveLength(2);
  });

  it('renders a context menu trigger', () => {
    const html = renderToStaticMarkup(
      <ContextMenu>
        <ContextMenuTrigger>Row</ContextMenuTrigger>
      </ContextMenu>,
    );
    expect(html).toContain('data-slot="context-menu-trigger"');
  });
});
