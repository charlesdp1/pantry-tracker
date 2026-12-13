import { IonItem, IonLabel, IonList, IonSegment, IonSegmentButton } from '@ionic/react';
import { useState } from 'react';
import { chooseAppearance, savedAppearance } from './appearance';
import type { Appearance } from './appearance';
import './AppearanceSetting.css';

const choices: Array<{ value: Appearance; label: string }> = [
  { value: 'light', label: 'Clair' },
  { value: 'system', label: 'Auto' },
  { value: 'dark', label: 'Sombre' },
];

export function AppearanceSetting() {
  const [appearance, setAppearance] = useState(savedAppearance);

  return (
    <>
      <h2 className="section-label">Apparence</h2>
      <IonList inset>
        <IonItem>
          <IonSegment
            className="appearance-segment"
            value={appearance}
            onIonChange={(event) => {
              const choice = choices.find(({ value }) => value === event.detail.value);
              if (choice) {
                setAppearance(choice.value);
                chooseAppearance(choice.value);
              }
            }}
          >
            {choices.map(({ value, label }) => (
              <IonSegmentButton key={value} value={value}>
                <IonLabel>{label}</IonLabel>
              </IonSegmentButton>
            ))}
          </IonSegment>
        </IonItem>
      </IonList>
    </>
  );
}
