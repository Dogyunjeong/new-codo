import { useTranslation } from 'react-i18next'
import { RoutePlaceholder } from '../src/components/navigation/RoutePlaceholder'

export default function SearchRoute() {
  const { t } = useTranslation()

  return <RoutePlaceholder title={t('discover.searchTitle')} />
}
