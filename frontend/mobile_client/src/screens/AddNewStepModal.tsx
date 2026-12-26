import React, { useState } from 'react'
import {
  View,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native'
import { CreateStepHeader } from '../components/create/CreateStepHeader'
import { JourneySelector } from '../components/create/JourneySelector'
import { StepContentInput } from '../components/create/StepContentInput'
import { MediaToolbar } from '../components/create/MediaToolbar'
import { MomentSelector, MomentType } from '../components/create/MomentSelector'
import { InspirationSection } from '../components/create/InspirationSection'
import { ReminderNote } from '../components/create/ReminderNote'
import { theme } from '../constants/theme'
import { useAddStepModal } from '../contexts/AddStepModalContext'

const ignorePress = () => {}

/**
 * Opened from any screen with `showModal()` from `useAddStepModal()`.
 * TODO(New Step team): save the step, then call `notifyStepCreated()` and
 * `hideModal()`. Until then Share stays off, so nobody loses a step they wrote.
 */
export const AddNewStepModal: React.FC = () => {
  const { isModalVisible, hideModal } = useAddStepModal()
  const [content, setContent] = useState('')
  const [selectedMoment, setSelectedMoment] = useState<MomentType>(null)

  const handleClose = () => {
    setContent('')
    setSelectedMoment(null)
    hideModal()
  }

  return (
    <Modal
      visible={isModalVisible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoid}
        >
          <CreateStepHeader
            onClose={handleClose}
            onShare={ignorePress}
            shareEnabled={false}
          />
          
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <JourneySelector
              journeyTitle="Your Hero's Journey"
              journeySubtitle="Personal growth journey"
              onPress={ignorePress}
            />
            
            <StepContentInput
              value={content}
              onChangeText={setContent}
              placeholder="What step would you add?"
            />
            
            <MediaToolbar
              onCamera={ignorePress}
              onVideo={ignorePress}
              onLink={ignorePress}
              onGallery={ignorePress}
            />
            
            <MomentSelector
              selectedMoment={selectedMoment}
              onSelectMoment={setSelectedMoment}
            />
            
            <InspirationSection
              onAddInspiration={ignorePress}
            />
            
            <ReminderNote />
            
            <View style={styles.bottomSpacer} />
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  bottomSpacer: {
    height: 50,
  },
})
