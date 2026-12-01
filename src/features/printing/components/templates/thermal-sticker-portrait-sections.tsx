import {
  portraitStickerContactSize,
  portraitStickerDestinationSize,
  portraitStickerPhoneLines,
} from '@/shared/printing';

export function PortraitStickerRoute({
  destination,
  location,
  source,
}: {
  destination: string;
  location: string;
  source?: string | null;
}) {
  return (
    <section className="vpx-sticker-route">
      <div>
        <div className="vpx-sticker-label">Destination</div>
        <div
          className="vpx-sticker-destination"
          style={{ fontSize: portraitStickerDestinationSize(destination) }}
        >
          {destination?.trim() || '-'}
        </div>
      </div>
      <div>
        <div className="vpx-sticker-label">Location</div>
        <div className="vpx-sticker-location">{location?.trim() || '-'}</div>
      </div>
      {source?.trim() ? (
        <div className="vpx-sticker-source">
          <div className="vpx-sticker-label">Source branch</div>
          <div className="vpx-sticker-source-value">{source.trim()}</div>
        </div>
      ) : null}
    </section>
  );
}

export function PortraitStickerContact({
  label,
  name,
  telephones,
  callSender,
}: {
  label: 'Receiver' | 'Sender';
  name: string;
  telephones: string;
  callSender?: boolean;
}) {
  const [primaryPhone, secondaryPhone] = portraitStickerPhoneLines(telephones);

  return (
    <div>
      <div className="vpx-sticker-contact-heading">
        <span className="vpx-sticker-label">{label}</span>
        {callSender ? (
          <span className="vpx-sticker-cs" title="Call sender before handing parcel to receiver">
            CS
          </span>
        ) : null}
      </div>
      <div className="vpx-sticker-name" style={{ fontSize: portraitStickerContactSize(name) }}>
        {name?.trim() || '-'}
      </div>
      <div className="vpx-sticker-phones">
        <div>{primaryPhone}</div>
        {secondaryPhone ? <div>{secondaryPhone}</div> : null}
      </div>
    </div>
  );
}
