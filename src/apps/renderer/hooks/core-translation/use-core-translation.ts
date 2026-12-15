import type { LocalContextProps } from '@internxt/drive-desktop-core/build/frontend/frontend.types';
import { useTranslation } from 'react-i18next';
import { useTranslationContext } from '../../context/LocalContext';

/** Adapts the app's translations to the shape that the views shared from core expect. */
export function useCoreTranslation(): LocalContextProps {
  const { language } = useTranslationContext();
  const { t } = useTranslation();
  return {
    language: language === 'es' || language === 'fr' || language === 'de' ? language : 'en',
    translate: (path, args) => String(t(path, { ...args })),
  };
}
