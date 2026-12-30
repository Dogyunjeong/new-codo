import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { useFocusAfterBlockDialog } from '../../../hooks/profile/useFocusAfterBlockDialog'
import { EmptyState } from '../../common/EmptyState'
import { blockingTestIds } from './blockingTestIds'

interface BlockedPeopleEmptyProps {
  /** The last person was just unblocked. */
  takesFocus: boolean
}

export const BlockedPeopleEmpty: React.FC<BlockedPeopleEmptyProps> = ({ takesFocus }) => {
  const { t } = useTranslation()
  const noticeRef = useFocusAfterBlockDialog(takesFocus)

  return (
    <View ref={noticeRef} tabIndex={-1} style={styles.notice}>
      <EmptyState
        iconName="ban"
        title={t('profile.blocking.empty.title')}
        message={t('profile.blocking.empty.message')}
        testID={blockingTestIds.empty}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  notice: {
    flexGrow: 1,
  },
})
