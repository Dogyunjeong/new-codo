import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../src/components/common/EmptyState'
import { ScreenFrame } from '../src/components/common/ScreenFrame'

export default function NotFoundRoute() {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <ScreenFrame>
      <EmptyState
        title={t('common.notFound.title')}
        message={t('common.notFound.message')}
        actionLabel={t('common.actions.goHome')}
        onActionPress={() => router.replace('/')}
      />
    </ScreenFrame>
  )
}
