import type { CSSProperties } from 'react';
import { landscapePrimaryFontSize } from './thermal-sticker-font-size.utils';

export function InfoBlock({
  label,
  primary,
  secondary,
  sourceBranchName,
}: {
  label: string;
  primary?: string | null;
  secondary?: string | null;
  sourceBranchName?: string | null;
}) {
  return (
    <section style={{ minWidth: 0, borderRight: '0.25mm solid #111', padding: '1.2mm 1.6mm' }}>
      <div
        style={{ fontSize: '2.5mm', fontWeight: 800, textTransform: 'uppercase', lineHeight: 1 }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: '1mm',
          fontSize: landscapePrimaryFontSize(primary),
          fontWeight: 800,
          lineHeight: 1,
          overflowWrap: 'anywhere',
        }}
      >
        {primary || '-'}
      </div>
      <div
        style={{
          marginTop: '0.8mm',
          fontSize: '3.4mm',
          fontWeight: 700,
          lineHeight: 1.08,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {secondary || '-'}
      </div>
      {sourceBranchName ? (
        <div style={{ marginTop: '1.2mm', fontSize: '2.4mm', fontWeight: 800 }}>
          SOURCE BRANCH
          <div
            style={{
              fontSize: landscapePrimaryFontSize(sourceBranchName),
              overflowWrap: 'anywhere',
            }}
          >
            {sourceBranchName}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function SenderBlock({
  senderName,
  senderTelephones,
}: {
  senderName: string;
  senderTelephones: string;
}) {
  return (
    <section
      style={{
        minWidth: 0,
        borderRight: '0.25mm solid #111',
        display: 'grid',
      }}
    >
      <PartyBlock label="Sender" name={senderName} telephones={senderTelephones} />
    </section>
  );
}

export function ParcelStack({
  parcelDetails,
}: {
  parcelContent?: string | null;
  parcelDetails: string;
}) {
  return (
    <section style={{ minWidth: 0, display: 'grid' }}>
      <ParcelBlock label="Parcel Details" value={parcelDetails} />
    </section>
  );
}

function PartyBlock({
  label,
  name,
  telephones,
  hasDivider = false,
}: {
  label: string;
  name: string;
  telephones: string;
  hasDivider?: boolean;
}) {
  return (
    <div
      style={{
        minWidth: 0,
        borderTop: hasDivider ? '0.25mm solid #111' : undefined,
        padding: '1mm 1.6mm',
      }}
    >
      <div
        style={{ fontSize: '2.5mm', fontWeight: 800, textTransform: 'uppercase', lineHeight: 1 }}
      >
        {label}
      </div>
      <div style={primaryValueStyle(name)}>{name || '-'}</div>
      <div style={{ marginTop: '0.7mm', fontSize: '3mm', fontWeight: 700, lineHeight: 1.05 }}>
        {telephones || '-'}
      </div>
    </div>
  );
}

function ParcelBlock({
  label,
  value,
  hasDivider = false,
}: {
  label: string;
  value?: string | null;
  hasDivider?: boolean;
}) {
  return (
    <div
      style={{
        minWidth: 0,
        borderTop: hasDivider ? '0.25mm solid #111' : undefined,
        padding: '1mm 1.6mm',
      }}
    >
      <div
        style={{ fontSize: '2.4mm', fontWeight: 800, textTransform: 'uppercase', lineHeight: 1 }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: '0.8mm',
          fontSize: '3.3mm',
          fontWeight: 700,
          lineHeight: 1,
          overflowWrap: 'anywhere',
        }}
      >
        {value || '-'}
      </div>
    </div>
  );
}

function primaryValueStyle(value?: string | null): CSSProperties {
  return {
    marginTop: '0.8mm',
    fontSize: landscapePrimaryFontSize(value),
    fontWeight: 800,
    lineHeight: 1,
    overflowWrap: 'anywhere',
  };
}
