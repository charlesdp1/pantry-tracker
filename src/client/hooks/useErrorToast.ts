import { useIonToast } from '@ionic/react';

export function useErrorToast() {
  const [presentToast] = useIonToast();
  return (message: string) =>
    void presentToast({ message, color: 'danger', duration: 4000, position: 'top' });
}
