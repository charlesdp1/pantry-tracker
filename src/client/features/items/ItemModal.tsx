import {
  IonAlert,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonModal,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonToast,
} from '@ionic/react';
import { useForm } from '@tanstack/react-form';
import { camera, close, trash } from 'ionicons/icons';
import { useRef, useState } from 'react';
import { kindSchema, kinds } from '../../../shared/schemas/items';
import type { Item, Kind } from '../../../shared/schemas/items';
import { errorMessage } from '../../lib/http';
import { PhotoSaveError, useDeleteItem, useSaveItem } from './api';
import { kindDisplay } from './kinds';
import type { PhotoChange } from './api';
import { resizePhoto } from './resizePhoto';

type Props = {
  item: Item | null | undefined;
  onClose: () => void;
};

export function ItemModal({ item, onClose }: Props) {
  const modal = useRef<HTMLIonModalElement>(null);
  // Dismissing through the modal plays the exit animation before `onClose` unmounts the form.
  const dismiss = () => void modal.current?.dismiss();

  return (
    <IonModal
      ref={modal}
      isOpen={item !== undefined}
      // A full-height sheet keeps swipe-to-dismiss without the card modal shrinking the page behind it.
      breakpoints={[0, 1]}
      initialBreakpoint={1}
      onDidDismiss={onClose}
    >
      {/* Keyed so each opening starts from that Item's saved values. */}
      {item !== undefined && <ItemForm key={item?.id ?? 'new'} item={item} onDone={dismiss} />}
    </IonModal>
  );
}

type PhotoDraft = { change: PhotoChange; previewUrl: string | null };

function ItemForm({ item, onDone }: { item: Item | null; onDone: () => void }) {
  const save = useSaveItem();
  const remove = useDeleteItem();
  const [presentToast] = useIonToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [photo, setPhoto] = useState<PhotoDraft>({
    change: undefined,
    previewUrl: item?.photoId ? `/api/photos/${item.photoId}` : null,
  });
  const busy = save.isPending || remove.isPending;
  // '' stands for no Kind: an IonSelectOption cannot hold null.
  const kind: Kind | '' = item?.kind ?? '';

  const showError = (message: string) =>
    void presentToast({ message, color: 'danger', duration: 4000, position: 'top' });

  const form = useForm({
    defaultValues: {
      name: item?.name ?? '',
      notes: item?.notes ?? '',
      kind,
      expirationDate: item?.expirationDate ?? '',
    },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync({
          id: item?.id,
          input: {
            ...value,
            kind: value.kind || null,
            expirationDate: value.expirationDate || null,
          },
          photo: photo.change,
        });
        onDone();
      } catch (error) {
        if (error instanceof PhotoSaveError) {
          void presentToast({
            message: `Article enregistré, mais la photo n’a pas pu être envoyée. ${errorMessage(error.cause)}`,
            color: 'warning',
            duration: 6000,
            position: 'top',
          });
          onDone();
        } else {
          showError(errorMessage(error));
        }
      }
    },
  });

  async function pickPhoto(file: File | undefined) {
    if (!file) {
      return;
    }
    try {
      const blob = await resizePhoto(file);
      releasePreview();
      setPhoto({ change: blob, previewUrl: URL.createObjectURL(blob) });
    } catch {
      showError('Impossible de lire cette photo.');
    }
  }

  function releasePreview() {
    if (photo.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(photo.previewUrl);
    }
  }

  async function deleteItem() {
    if (!item) {
      return;
    }
    try {
      await remove.mutateAsync(item.id);
      onDone();
    } catch (error) {
      showError(errorMessage(error));
    }
  }

  return (
    <>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={onDone}>Annuler</IonButton>
          </IonButtons>
          <IonTitle>{item ? 'Modifier l’article' : 'Nouvel article'}</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <IonList inset>
          <form.Field
            name="name"
            validators={{
              onSubmit: ({ value }) => (value.trim() ? undefined : 'Le nom est requis.'),
            }}
          >
            {(field) => (
              <IonItem>
                <IonInput
                  label="Nom"
                  labelPlacement="stacked"
                  value={field.state.value}
                  onIonInput={(event) => field.handleChange(event.detail.value ?? '')}
                  onIonBlur={field.handleBlur}
                  autocomplete="off"
                  className={field.state.meta.errors.length > 0 ? 'ion-invalid ion-touched' : ''}
                  errorText={field.state.meta.errors.map(String).join(' ')}
                />
              </IonItem>
            )}
          </form.Field>

          <form.Field name="kind">
            {(field) => (
              <IonItem>
                <IonSelect
                  label="Catégorie"
                  interface="popover"
                  interfaceOptions={{ cssClass: 'kind-popover' }}
                  value={field.state.value}
                  onIonChange={(event) => {
                    const picked = kindSchema.safeParse(event.detail.value);
                    field.handleChange(picked.success ? picked.data : '');
                  }}
                >
                  <IonSelectOption value="">Aucune</IonSelectOption>
                  {kinds.map((option) => (
                    <IonSelectOption key={option} value={option}>
                      {kindDisplay[option].emoji} {kindDisplay[option].label}
                    </IonSelectOption>
                  ))}
                </IonSelect>
              </IonItem>
            )}
          </form.Field>

          <form.Field name="expirationDate">
            {(field) => (
              <IonItem>
                <IonInput
                  type="date"
                  label="Date d’expiration (optionnelle)"
                  labelPlacement="stacked"
                  value={field.state.value}
                  onIonInput={(event) => field.handleChange(event.detail.value ?? '')}
                />
                {field.state.value && (
                  <IonButton
                    slot="end"
                    fill="clear"
                    color="medium"
                    aria-label="Retirer la date"
                    onClick={() => field.handleChange('')}
                  >
                    <IonIcon slot="icon-only" icon={close} />
                  </IonButton>
                )}
              </IonItem>
            )}
          </form.Field>

          <form.Field name="notes">
            {(field) => (
              <IonItem>
                <IonTextarea
                  label="Notes (optionnelles)"
                  labelPlacement="stacked"
                  autoGrow
                  rows={2}
                  value={field.state.value}
                  onIonInput={(event) => field.handleChange(event.detail.value ?? '')}
                />
              </IonItem>
            )}
          </form.Field>
        </IonList>

        <div className="ion-padding-horizontal">
          {photo.previewUrl && <img src={photo.previewUrl} alt="" className="photo-preview" />}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="visually-hidden"
            tabIndex={-1}
            onChange={(event) => void pickPhoto(event.target.files?.[0])}
          />
          <IonButton expand="block" fill="outline" onClick={() => fileInput.current?.click()}>
            <IonIcon slot="start" icon={camera} />
            {photo.previewUrl ? 'Changer la photo' : 'Ajouter une photo'}
          </IonButton>
          {photo.previewUrl && (
            <IonButton
              expand="block"
              fill="clear"
              color="medium"
              onClick={() => {
                releasePreview();
                setPhoto({ change: null, previewUrl: null });
              }}
            >
              Retirer la photo
            </IonButton>
          )}
          {item && (
            <IonButton
              expand="block"
              fill="clear"
              color="danger"
              disabled={busy}
              onClick={() => setConfirmingDelete(true)}
            >
              <IonIcon slot="start" icon={trash} />
              Supprimer l’article
            </IonButton>
          )}
        </div>
      </IonContent>

      <IonFooter>
        <IonToolbar className="ion-padding-horizontal">
          <IonButton expand="block" disabled={busy} onClick={() => void form.handleSubmit()}>
            {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
          </IonButton>
        </IonToolbar>
      </IonFooter>

      <IonAlert
        isOpen={confirmingDelete}
        header={`Supprimer « ${item?.name} » ?`}
        message="L’article et sa photo seront supprimés définitivement."
        buttons={[
          { text: 'Annuler', role: 'cancel' },
          { text: 'Supprimer', role: 'destructive', handler: () => void deleteItem() },
        ]}
        onDidDismiss={() => setConfirmingDelete(false)}
      />
    </>
  );
}
