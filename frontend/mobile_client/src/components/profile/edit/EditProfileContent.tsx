import React from 'react'
import { useTranslation } from 'react-i18next'
import { useEditProfileLoading } from '../../../hooks/profile/useEditProfileLoading'
import { ErrorState } from '../../common/ErrorState'
import { LoadingState } from '../../common/LoadingState'
import { EditProfileForm } from './EditProfileForm'
import { EditProfileHeader } from './EditProfileHeader'

/** Shows the form once the stored profile is there. */
export const EditProfileContent: React.FC = () => {
  const { t } = useTranslation()
  const { profile, hasFailed, retry } = useEditProfileLoading()

  if (hasFailed) {
    return (
      <>
        <EditProfileHeader />
        <ErrorState title={t('profile.edit.loadFailed')} onRetry={retry} />
      </>
    )
  }

  if (!profile) {
    return (
      <>
        <EditProfileHeader />
        <LoadingState />
      </>
    )
  }

  return <EditProfileForm profile={profile} />
}
