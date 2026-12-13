import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonList,
  IonModal,
  IonNote,
  IonTitle,
  IonToggle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { AppearanceSetting } from '../appearance/AppearanceSetting';
import { useErrorToast } from '../../hooks/useErrorToast';
import { ApiError, errorMessage } from '../../lib/http';
import {
  PermissionDeniedError,
  PushUnavailableError,
  pushSupported,
  reminderSubscriptionQuery,
  useTestReminder,
  useToggleReminders,
} from './api';
import './SettingsModal.css';

type Props = { isOpen: boolean; onClose: () => void };

function toggleErrorMessage(error: unknown) {
  if (error instanceof PermissionDeniedError) {
    return 'Les notifications sont bloquées. Autorisez-les dans les réglages du téléphone.';
  }
  if (error instanceof PushUnavailableError) {
    return 'Ce navigateur ne peut pas recevoir de notifications.';
  }
  return errorMessage(error);
}

export function SettingsModal({ isOpen, onClose }: Props) {
  const modal = useRef<HTMLIonModalElement>(null);

  return (
    <IonModal
      ref={modal}
      isOpen={isOpen}
      breakpoints={[0, 1]}
      initialBreakpoint={1}
      onDidDismiss={onClose}
    >
      <IonHeader>
        <IonToolbar>
          <IonTitle>Réglages</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={() => void modal.current?.dismiss()}>OK</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <AppearanceSetting />
        {isOpen && <ReminderSettings />}
      </IonContent>
    </IonModal>
  );
}

function ReminderSettings() {
  const subscription = useQuery(reminderSubscriptionQuery);
  const toggle = useToggleReminders();
  const test = useTestReminder();
  const [presentToast] = useIonToast();
  const showError = useErrorToast();
  const endpoint = subscription.data ?? null;
  const on = toggle.isPending ? toggle.variables : endpoint !== null;

  return (
    <>
      <h2 className="section-label">Rappels</h2>
      <IonList inset>
        <IonItem>
          <IonToggle
            checked={on}
            disabled={!pushSupported || subscription.isPending || toggle.isPending}
            onIonChange={(event) =>
              toggle.mutate(event.detail.checked, {
                onError: (error) => showError(toggleErrorMessage(error)),
              })
            }
          >
            Rappels d’expiration
          </IonToggle>
        </IonItem>
      </IonList>
      <IonNote className="settings-note">
        {pushSupported
          ? 'Chaque matin, la liste des articles qui expirent aujourd’hui ou dans 7 jours.'
          : 'Ajoutez Bouffe à l’écran d’accueil pour activer les rappels.'}
      </IonNote>
      {endpoint && (
        <IonButton
          fill="clear"
          size="small"
          className="settings-link"
          disabled={test.isPending}
          onClick={() =>
            test.mutate(endpoint, {
              onSuccess: () =>
                void presentToast({ message: 'Rappel envoyé.', duration: 2000, position: 'top' }),
              onError: (error) =>
                showError(
                  // The server forgot this device, or its push service just said it is gone.
                  error instanceof ApiError && error.code === 'notFound'
                    ? 'Cet appareil ne reçoit plus les rappels. Désactivez puis réactivez-les.'
                    : errorMessage(error),
                ),
            })
          }
        >
          Envoyer un rappel test
        </IonButton>
      )}
    </>
  );
}
