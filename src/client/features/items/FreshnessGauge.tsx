import { IonIcon } from '@ionic/react';
import { thermometerOutline } from 'ionicons/icons';
import { useId } from 'react';
import { fullFreshnessDays } from '../../../shared/expiration';
import type { Freshness } from '../../../shared/expiration';
import { formatDaysLeft } from './format';
import './FreshnessGauge.css';

const knobSize = '22px';

export function FreshnessGauge({
  freshness,
  size,
}: {
  freshness: Freshness;
  size: 'compact' | 'large';
}) {
  const captionId = useId();
  const label = formatDaysLeft(freshness.daysLeft);
  const large = size === 'large';
  return (
    <div className={`freshness freshness-${size} freshness-${freshness.status}`}>
      {large && (
        <div className="freshness-caption">
          <IonIcon icon={thermometerOutline} aria-hidden="true" />
          <span id={captionId}>Fraîcheur</span>
          <span className="freshness-days" aria-hidden="true">
            {label}
          </span>
        </div>
      )}
      <div
        className="freshness-track"
        role="meter"
        {...(large ? { 'aria-labelledby': captionId } : { 'aria-label': 'Fraîcheur' })}
        aria-valuemin={0}
        aria-valuemax={fullFreshnessDays}
        aria-valuenow={Math.round(freshness.fill * fullFreshnessDays)}
        aria-valuetext={label}
      >
        {large ? (
          // Full freshness sits at the green left end; the knob stays inside the track at both ends.
          <div
            className="freshness-knob"
            style={{
              inlineSize: knobSize,
              insetInlineStart: `calc(${1 - freshness.fill} * (100% - ${knobSize}))`,
            }}
          />
        ) : (
          <div className="freshness-fill" style={{ inlineSize: `${freshness.fill * 100}%` }} />
        )}
      </div>
    </div>
  );
}
