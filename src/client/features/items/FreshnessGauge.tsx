import { useId } from 'react';
import { fullFreshnessDays } from '../../../shared/expiration';
import type { Freshness } from '../../../shared/expiration';
import { formatDaysLeft } from './format';
import './FreshnessGauge.css';

export function FreshnessGauge({
  freshness,
  size,
}: {
  freshness: Freshness;
  size: 'compact' | 'large';
}) {
  const captionId = useId();
  const label = formatDaysLeft(freshness.daysLeft);
  return (
    <div className={`freshness freshness-${size} freshness-${freshness.status}`}>
      {size === 'large' && (
        <div className="freshness-caption">
          <span id={captionId}>Fraîcheur</span>
          <span className="freshness-days" aria-hidden="true">
            {label}
          </span>
        </div>
      )}
      <div
        className="freshness-track"
        role="meter"
        {...(size === 'large' ? { 'aria-labelledby': captionId } : { 'aria-label': 'Fraîcheur' })}
        aria-valuemin={0}
        aria-valuemax={fullFreshnessDays}
        aria-valuenow={Math.round(freshness.fill * fullFreshnessDays)}
        aria-valuetext={label}
      >
        <div className="freshness-fill" style={{ inlineSize: `${freshness.fill * 100}%` }} />
      </div>
    </div>
  );
}
