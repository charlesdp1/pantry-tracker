import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonLabel,
  IonModal,
  IonNote,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
  useIonLoading,
  useIonToast,
} from '@ionic/react';
import { useForm } from '@tanstack/react-form';
import {
  add,
  barcodeOutline,
  camera,
  checkmark,
  close,
  remove as minus,
  trash,
} from 'ionicons/icons';
import { useRef, useState } from 'react';
import type { Opening } from '../../../shared/expiration';
import {
  kindSchema,
  kinds,
  locationSchema,
  locations,
  maxQuantity,
} from '../../../shared/schemas/items';
import type { Item, ItemLocation, Kind } from '../../../shared/schemas/items';
import { useToday } from '../../hooks/useToday';
import { useErrorToast } from '../../hooks/useErrorToast';
import { errorMessage } from '../../lib/http';
import { AfterSaveError, useDeleteItem, useSaveItem } from './api';
import { BarcodeScanner } from './BarcodeScanner';
import { DeleteItemAlert } from './DeleteItemAlert';
import { kindDisplay } from './kinds';
import { formatDate } from './format';
import { locationLabels } from './locations';
import { lookupProduct } from './openFoodFacts';
import { OpenItemSheet } from './OpenItemSheet';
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
  const showError = useErrorToast();
  const [presentLoading, dismissLoading] = useIonLoading();
  const today = useToday();
  const fileInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLIonInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [choosingDuration, setChoosingDuration] = useState(false);
  const [viewingPhoto, setViewingPhoto] = useState(false);
  // Applied after saving, when the saved Quantity decides between opening in place and splitting one
  // unit off.
  const [pendingOpening, setPendingOpening] = useState<Opening | null>(null);
  const [photo, setPhoto] = useState<PhotoDraft>({
    change: undefined,
    previewUrl: item?.photoId ? `/api/photos/${item.photoId}` : null,
  });
  const busy = save.isPending || remove.isPending;
  // '' stands for no Kind, or for no Location picked yet on a new Item: a form value cannot hold null.
  const kind: Kind | '' = item?.kind ?? '';
  const itemLocation: ItemLocation | '' = item?.location ?? '';

  const form = useForm({
    defaultValues: {
      name: item?.name ?? '',
      notes: item?.notes ?? '',
      kind,
      location: itemLocation,
      storedAt: item?.storedAt ?? today,
      expirationDate: item?.expirationDate ?? '',
      openedAt: item?.openedAt ?? '',
      quantity: item?.quantity ?? 1,
    },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync({
          id: item?.id,
          input: {
            ...value,
            kind: value.kind || null,
            // The field's validator already refused ''.
            location: locationSchema.parse(value.location),
            // A cleared date input means today rather than an error.
            storedAt: value.storedAt || today,
            expirationDate: value.expirationDate || null,
            openedAt: value.openedAt || null,
          },
          photo: photo.change,
          opening: pendingOpening ?? undefined,
        });
        onDone();
      } catch (error) {
        if (error instanceof AfterSaveError) {
          const failed =
            error.step === 'photo'
              ? 'la photo n’a pas pu être envoyée'
              : 'l’ouverture n’a pas pu être enregistrée';
          void presentToast({
            message: `Article enregistré, mais ${failed}. ${errorMessage(error.cause)}`,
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

  async function fillFromBarcode(barcode: string) {
    setScanning(false);
    await presentLoading({ message: 'Recherche du produit…' });
    const product = await lookupProduct(barcode).catch(() => 'failed' as const);
    const productPhoto =
      product !== 'failed' && product?.imageUrl
        ? // A missing Photo only leaves one more thing to add by hand, so its failure stays silent.
          await downloadPhoto(product.imageUrl).catch(() => null)
        : null;
    await dismissLoading();

    if (product === 'failed' || !product) {
      void presentToast({
        message: product ? 'Recherche impossible, réessayez.' : 'Produit introuvable.',
        duration: 3000,
        position: 'top',
      });
      return;
    }
    if (product.name) {
      form.setFieldValue('name', product.name);
    } else {
      void nameInput.current?.setFocus();
    }
    if (productPhoto) {
      releasePreview();
      setPhoto({ change: productPhoto, previewUrl: URL.createObjectURL(productPhoto) });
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
                  ref={nameInput}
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

          <form.Field
            name="location"
            validators={{
              onSubmit: ({ value }) => (value ? undefined : 'L’emplacement est requis.'),
            }}
          >
            {(field) => (
              <IonItem>
                <div className="location-field">
                  <span id="location-label" className="location-label">
                    Emplacement
                  </span>
                  <IonSegment
                    aria-labelledby="location-label"
                    value={field.state.value || undefined}
                    onIonChange={(event) => {
                      const picked = locationSchema.safeParse(event.detail.value);
                      if (!picked.success) {
                        return;
                      }
                      field.handleChange(picked.data);
                      // A new Location starts a new Stored Date, still editable before saving; going
                      // back to the saved Location restores the saved one.
                      const back = item && picked.data === item.location;
                      form.setFieldValue('storedAt', back ? item.storedAt : today);
                    }}
                  >
                    {locations.map((option) => (
                      <IonSegmentButton key={option} value={option}>
                        <IonLabel>{locationLabels[option]}</IonLabel>
                      </IonSegmentButton>
                    ))}
                  </IonSegment>
                  {field.state.meta.errors.length > 0 && (
                    <IonNote color="danger">
                      {field.state.meta.errors.map(String).join(' ')}
                    </IonNote>
                  )}
                </div>
              </IonItem>
            )}
          </form.Field>

          <form.Field name="quantity">
            {(field) => (
              <IonItem>
                <IonLabel id="quantity-label">Quantité</IonLabel>
                <div
                  slot="end"
                  className="quantity-field"
                  role="group"
                  aria-labelledby="quantity-label"
                >
                  <IonButton
                    fill="clear"
                    aria-label="Retirer une unité"
                    disabled={field.state.value <= 1}
                    onClick={() => field.handleChange(field.state.value - 1)}
                  >
                    <IonIcon slot="icon-only" icon={minus} />
                  </IonButton>
                  <span className="quantity-value" aria-live="polite">
                    {field.state.value}
                  </span>
                  <IonButton
                    fill="clear"
                    aria-label="Ajouter une unité"
                    disabled={field.state.value >= maxQuantity}
                    onClick={() => field.handleChange(field.state.value + 1)}
                  >
                    <IonIcon slot="icon-only" icon={add} />
                  </IonButton>
                </div>
              </IonItem>
            )}
          </form.Field>

          <form.Field name="storedAt">
            {(field) => (
              <IonItem>
                <IonInput
                  type="date"
                  label="Rangé le"
                  labelPlacement="stacked"
                  max={today}
                  value={field.state.value}
                  onIonInput={(event) => field.handleChange(event.detail.value ?? '')}
                />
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

          <form.Field name="openedAt">
            {(field) =>
              field.state.value ? (
                <IonItem>
                  <IonInput
                    type="date"
                    label="Ouvert le"
                    labelPlacement="stacked"
                    max={today}
                    value={field.state.value}
                    onIonInput={(event) => field.handleChange(event.detail.value ?? '')}
                  />
                  <IonButton
                    slot="end"
                    fill="clear"
                    color="medium"
                    aria-label="Retirer la date d’ouverture"
                    onClick={() => field.handleChange('')}
                  >
                    <IonIcon slot="icon-only" icon={close} />
                  </IonButton>
                </IonItem>
              ) : pendingOpening ? (
                <IonItem>
                  <IonLabel>
                    <form.Subscribe selector={(state) => state.values.quantity}>
                      {(quantity) => (quantity > 1 ? 'Une unité sera ouverte' : 'Sera ouvert')}
                    </form.Subscribe>
                    <p>Jusqu’au {formatDate(pendingOpening.expirationDate)}</p>
                  </IonLabel>
                  <IonButton
                    slot="end"
                    fill="clear"
                    color="medium"
                    aria-label="Ne pas ouvrir"
                    onClick={() => setPendingOpening(null)}
                  >
                    <IonIcon slot="icon-only" icon={close} />
                  </IonButton>
                </IonItem>
              ) : (
                <IonItem>
                  <IonButton
                    className="mark-opened"
                    size="default"
                    fill="outline"
                    onClick={() => setChoosingDuration(true)}
                  >
                    <span slot="start" className="mark-opened-emoji" aria-hidden="true">
                      🫙
                    </span>
                    Marquer comme ouvert
                  </IonButton>
                </IonItem>
              )
            }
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
          {photo.previewUrl && (
            <div className="photo-preview">
              <button
                type="button"
                className="photo-preview-open"
                aria-label="Agrandir la photo"
                onClick={() => setViewingPhoto(true)}
              >
                <img src={photo.previewUrl} alt="" />
              </button>
              <button
                type="button"
                className="photo-remove"
                aria-label="Retirer la photo"
                onClick={() => {
                  releasePreview();
                  setPhoto({ change: null, previewUrl: null });
                }}
              >
                <IonIcon icon={close} />
              </button>
            </div>
          )}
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
          <div className="form-actions">
            {!item && (
              <IonButton fill="outline" disabled={busy} onClick={() => setScanning(true)}>
                <IonIcon slot="start" icon={barcodeOutline} />
                Scan
              </IonButton>
            )}
            <IonButton disabled={busy} onClick={() => void form.handleSubmit()}>
              <IonIcon slot="start" icon={checkmark} />
              {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
            </IonButton>
          </div>
        </IonToolbar>
      </IonFooter>

      <BarcodeScanner
        isOpen={scanning}
        onScan={(barcode) => void fillFromBarcode(barcode)}
        onError={() => {
          setScanning(false);
          showError('Impossible d’utiliser la caméra.');
        }}
        onClose={() => setScanning(false)}
      />

      <PhotoViewer
        url={viewingPhoto ? photo.previewUrl : null}
        onClose={() => setViewingPhoto(false)}
      />

      {choosingDuration && (
        <OpenItemSheet
          expirationDate={form.getFieldValue('expirationDate') || null}
          today={today}
          onPick={setPendingOpening}
          onDismiss={() => setChoosingDuration(false)}
        />
      )}

      {confirmingDelete && item && (
        <DeleteItemAlert
          item={item}
          onConfirm={() => void deleteItem()}
          onDismiss={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}

// Shows the whole, uncropped Photo so its details can be read; the form only shows a square crop.
function PhotoViewer({ url, onClose }: { url: string | null; onClose: () => void }) {
  const modal = useRef<HTMLIonModalElement>(null);
  const dismiss = () => void modal.current?.dismiss();

  return (
    <IonModal
      ref={modal}
      isOpen={url !== null}
      // A full-height sheet gives swipe-down-to-close.
      breakpoints={[0, 1]}
      initialBreakpoint={1}
      handle={false}
      className="photo-viewer"
      onDidDismiss={onClose}
    >
      <IonContent onClick={dismiss}>
        {url && <img src={url} alt="" />}
        {/* The tap bubbles to IonContent, which closes the viewer. */}
        <button type="button" className="photo-viewer-close" aria-label="Fermer">
          <IonIcon icon={close} />
        </button>
      </IonContent>
    </IonModal>
  );
}

async function downloadPhoto(url: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Photo download failed: ${response.status}`);
  }
  return resizePhoto(await response.blob());
}
