import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useModalCloseRequest } from '../../hooks/useModalCloseRequest'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from './IconButton'
import { KeyboardArea } from './KeyboardArea'
import { ModalBackdrop } from './ModalBackdrop'

export interface BottomSheetProps {
  isVisible: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  testID?: string
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  isVisible,
  onClose,
  title,
  children,
  testID = testIds.common.bottomSheet,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const insets = useSafeAreaInsets()
  const isReducedMotion = useReducedMotion()
  const handleRequestClose = useModalCloseRequest(onClose)

  return (
    <Modal
      visible={isVisible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={isReducedMotion ? 'none' : 'fade'}
      onRequestClose={handleRequestClose}
      accessibilityLabel={title}
    >
      <KeyboardArea style={[styles.screen, { paddingTop: insets.top }]}>
        <View
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={() => onClose()}
          style={styles.sheet}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text accessibilityRole={title ? 'header' : undefined} style={styles.title}>
              {title}
            </Text>
            <IconButton
              testID={testIds.common.modalCloseButton}
              iconName="xmark"
              accessibilityLabel={t('common.actions.close')}
              onPress={onClose}
            />
          </View>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={{ paddingBottom: insets.bottom + theme.spacing.lg }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
        <ModalBackdrop onPress={onClose} />
      </KeyboardArea>
    </Modal>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      justifyContent: 'flex-end',
    },
    sheet: {
      alignSelf: 'center',
      width: '100%',
      maxWidth: 560,
      maxHeight: '90%',
      borderTopLeftRadius: theme.borderRadius.xxl,
      borderTopRightRadius: theme.borderRadius.xxl,
      backgroundColor: theme.colors.sheet,
    },
    handle: {
      alignSelf: 'center',
      width: 36,
      height: 4,
      marginVertical: theme.spacing.sm,
      borderRadius: 2,
      backgroundColor: theme.colors.insetBar,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.xs,
    },
    title: {
      ...theme.typography.screenHeader,
      flex: 1,
      color: theme.colors.primaryText,
    },
    // The sheet is as tall as its content until it reaches its maximum height.
    scrollView: {
      flexGrow: 0,
      flexShrink: 1,
    },
  })
