import { useTranslation } from 'react-i18next'
import { RoutePlaceholder } from '../../src/components/navigation/RoutePlaceholder'

export default function StepRoute() {
  const { t } = useTranslation()

  return <RoutePlaceholder title={t('journey.stepTitle')} />
}
