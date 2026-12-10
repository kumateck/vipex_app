import { useState } from 'react';
import { encodeGroupPhoto } from '../utils/group-photo';

export function useGroupEditor(initial?: {
  name: string | null;
  description: string | null;
  photo: string | null;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [photo, setPhoto] = useState(initial?.photo ?? null);
  const [isReadingPhoto, setReadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  return {
    name,
    setName,
    description,
    setDescription,
    photo,
    isReadingPhoto,
    photoError,
    clearPhoto: () => {
      setPhotoError('');
      setPhoto(null);
    },
    async selectPhoto(file: File) {
      setReadingPhoto(true);
      setPhotoError('');
      try {
        setPhoto(await encodeGroupPhoto(file));
      } catch (error) {
        setPhotoError(
          error instanceof Error ? error.message : 'The group photo could not be opened.',
        );
      } finally {
        setReadingPhoto(false);
      }
    },
  };
}
