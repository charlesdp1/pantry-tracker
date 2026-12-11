import { useForm } from '@tanstack/react-form';
import { Camera, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Item } from '../../../shared/schemas/items';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../../components/ui/alert-dialog';
import { Button } from '../../components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '../../components/ui/drawer';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { errorMessage } from '../../lib/http';
import { PhotoSaveError, useDeleteItem, useSaveItem } from './api';
import type { PhotoChange } from './api';
import { resizePhoto } from './resizePhoto';

type Props = { item: Item | null | undefined; open: boolean; onClose: () => void };

export function ItemDrawer({ item, open, onClose }: Props) {
  return (
    <Drawer open={open} onOpenChange={(next) => !next && onClose()} repositionInputs={false}>
      <DrawerContent>
        {/* Keyed so each opening starts from that Item's saved values. */}
        {item !== undefined && <ItemForm key={item?.id ?? 'new'} item={item} onDone={onClose} />}
      </DrawerContent>
    </Drawer>
  );
}

type PhotoDraft = { change: PhotoChange; previewUrl: string | null };

function ItemForm({ item, onDone }: { item: Item | null; onDone: () => void }) {
  const save = useSaveItem();
  const remove = useDeleteItem();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [photo, setPhoto] = useState<PhotoDraft>({
    change: undefined,
    previewUrl: item?.photoId ? `/api/photos/${item.photoId}` : null,
  });
  const busy = save.isPending || remove.isPending;

  const form = useForm({
    defaultValues: {
      name: item?.name ?? '',
      notes: item?.notes ?? '',
      expirationDate: item?.expirationDate ?? '',
    },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync({
          id: item?.id,
          input: { ...value, expirationDate: value.expirationDate || null },
          photo: photo.change,
        });
        onDone();
      } catch (error) {
        if (error instanceof PhotoSaveError) {
          toast.warning(
            `Article enregistré, mais la photo n’a pas pu être envoyée. ${errorMessage(error.cause)}`,
          );
          onDone();
        } else {
          toast.error(errorMessage(error));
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
      toast.error('Impossible de lire cette photo.');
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
      toast.error(errorMessage(error));
    }
  }

  return (
    <form
      className="flex max-h-[85dvh] flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DrawerHeader>
        <DrawerTitle>{item ? 'Modifier l’article' : 'Nouvel article'}</DrawerTitle>
        <DrawerDescription className="sr-only">
          Nom, date d’expiration, notes et photo de l’article.
        </DrawerDescription>
      </DrawerHeader>

      <div className="space-y-4 overflow-y-auto px-4">
        <form.Field
          name="name"
          validators={{
            onSubmit: ({ value }) => (value.trim() ? undefined : 'Le nom est requis.'),
          }}
        >
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor={field.name}>Nom</Label>
              <Input
                id={field.name}
                className="h-11 text-base"
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                aria-invalid={field.state.meta.errors.length > 0}
                autoComplete="off"
              />
              {field.state.meta.errors.map((error) => (
                <p key={String(error)} className="text-sm text-destructive">
                  {error}
                </p>
              ))}
            </div>
          )}
        </form.Field>

        <form.Field name="expirationDate">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor={field.name}>Date d’expiration (optionnelle)</Label>
              <div className="flex gap-2">
                <Input
                  id={field.name}
                  type="date"
                  className="h-11 text-base"
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                {field.state.value && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="size-11"
                    aria-label="Retirer la date"
                    onClick={() => field.handleChange('')}
                  >
                    <X />
                  </Button>
                )}
              </div>
            </div>
          )}
        </form.Field>

        <form.Field name="notes">
          {(field) => (
            <div className="space-y-1.5">
              <Label htmlFor={field.name}>Notes (optionnelles)</Label>
              <Textarea
                id={field.name}
                className="text-base"
                rows={2}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
              />
            </div>
          )}
        </form.Field>

        <div className="space-y-1.5">
          <span className="text-sm font-medium">Photo (optionnelle)</span>
          {photo.previewUrl && (
            <img
              src={photo.previewUrl}
              alt=""
              className="max-h-64 w-full rounded-lg border bg-muted object-contain"
            />
          )}
          <div className="flex gap-2">
            <Button asChild variant="outline" className="h-11 flex-1">
              <label>
                <Camera />
                {photo.previewUrl ? 'Changer la photo' : 'Ajouter une photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => void pickPhoto(event.target.files?.[0])}
                />
              </label>
            </Button>
            {photo.previewUrl && (
              <Button
                type="button"
                variant="ghost"
                className="h-11"
                onClick={() => {
                  releasePreview();
                  setPhoto({ change: null, previewUrl: null });
                }}
              >
                Retirer
              </Button>
            )}
          </div>
        </div>
      </div>

      <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button type="submit" className="h-12 text-base" disabled={busy}>
          {save.isPending ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
        {item && (
          <Button
            type="button"
            variant="ghost"
            className="h-11 text-destructive"
            disabled={busy}
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2 />
            Supprimer
          </Button>
        )}
      </DrawerFooter>

      <AlertDialog open={confirmingDelete} onOpenChange={setConfirmingDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer « {item?.name} » ?</AlertDialogTitle>
            <AlertDialogDescription>
              L’article et sa photo seront supprimés définitivement.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="h-11 bg-destructive text-white hover:bg-destructive/90"
              onClick={() => void deleteItem()}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
