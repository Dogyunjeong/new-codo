import React, { memo } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { StepStory } from '@base/shared-types'
import { Theme } from '../../constants/theme'
import { testIds } from '../../constants/testIds'
import type { StepActions } from '../../hooks/feed/useStepActions'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardIconButton } from '../cards/CardIconButton'
import { isStepSeenOnlyByAuthor } from '../cards/isStepSeenOnlyByAuthor'
import { getPersonName } from '../feed/personNames'
import { getStepPerson } from '../feed/step-detail/stepPeople'
import { getLinePosition } from '../line'
import { InspiredByRow, PreviousStepRow, StepAuthorRow, StepLineActions } from '../step-line'
import { HomeStoryContent } from './HomeStoryContent'
import { HomeStoryEnd } from './HomeStoryEnd'
import { homeTestIds } from './homeTestIds'
import { JourneyTitleRow } from './JourneyTitleRow'

interface Props {
  story: StepStory
  readerId?: string
  stepActions: StepActions
  onMorePress: (step: StepStory) => void
  onRelatedPeoplePress: (step: StepStory) => void
}

/**
 * One journey on Home: its newest step, the step before it, and who related to it.
 * Memoized, so a press on "I'm With You" renders one story and not the list.
 */
export const HomeStory = memo<Props>(function HomeStory({
  story,
  readerId,
  stepActions,
  onMorePress,
  onRelatedPeoplePress,
}) {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { id, author, journey, previousStep, inspiredBy, moment, isMilestone, isLastStep } = story
  const authorName = getPersonName(author)
  const position = getLinePosition(moment)
  const hasRowAbove = previousStep !== null || inspiredBy !== null
  const openThisStep = () => stepActions.openStep(id)

  return (
    <View
      role="article"
      aria-label={
        journey ? t('home.story.label', { name: authorName, journeyTitle: journey.title }) : authorName
      }
      testID={testIds.feed.postCard(id)}
      style={styles.story}
    >
      <JourneyTitleRow
        title={journey?.title}
        onPress={() => journey && stepActions.openJourney(journey.journeyId)}
        testID={homeTestIds.story.journeyTitle(id)}
      >
        <CardIconButton
          iconName="ellipsis-vertical"
          onPress={() => onMorePress(story)}
          accessibilityLabel={t('home.story.moreOptions', { name: authorName })}
          testID={testIds.feed.moreButton(id)}
        />
      </JourneyTitleRow>
      {previousStep ? (
        <PreviousStepRow
          text={previousStep.excerpt}
          hasPhotos={previousStep.hasPhotos}
          date={previousStep.happenedAt}
          isPrivate={isStepSeenOnlyByAuthor({ isPrivate: previousStep.isPrivate, journey })}
          nextStepDate={story.happenedAt}
          moment={previousStep.moment}
          isMilestone={previousStep.isMilestone}
          leaves={position}
          onPress={() => stepActions.openStep(previousStep.stepId)}
          testID={homeTestIds.story.previousStep(id)}
        />
      ) : null}
      {inspiredBy ? (
        <InspiredByRow
          authorName={getPersonName({
            displayName: inspiredBy.authorDisplayName ?? '',
            username: inspiredBy.authorUsername,
          })}
          authorAvatarUrl={inspiredBy.authorAvatarUrl}
          position={position}
          isBeforeFirstStep={previousStep === null}
          onPress={() => stepActions.openStep(inspiredBy.stepId)}
          testID={homeTestIds.story.inspiredBy(id)}
        />
      ) : null}
      <StepAuthorRow
        author={getStepPerson(author, readerId)}
        date={story.happenedAt}
        sharedAt={story.createdAt}
        moment={moment}
        isMilestone={isMilestone}
        enters={hasRowAbove ? 'solid' : 'none'}
        isFirstStep={journey !== null && previousStep === null}
        isPrivate={isStepSeenOnlyByAuthor(story)}
        onAuthorPress={() => stepActions.openAuthor(author.userId)}
      >
        <HomeStoryContent step={story} stepActions={stepActions} />
      </StepAuthorRow>
      <StepLineActions
        layout="oneRow"
        authorName={authorName}
        moment={moment}
        leaves={isLastStep ? 'open' : position}
        isWithYou={story.isLikedByMe}
        onWithYouPress={() => stepActions.toggleStepLiked(story)}
        withYouCount={story.likesCount}
        commentsCount={story.commentsCount}
        onCommentPress={openThisStep}
        onRelatePress={() => stepActions.relateToStep(id)}
        testIDs={{
          withYou: testIds.feed.likeButton(id),
          comment: testIds.feed.commentButton(id),
          relate: testIds.feed.relateButton(id),
        }}
      />
      <HomeStoryEnd
        story={story}
        readerId={readerId}
        onRelatedPeoplePress={onRelatedPeoplePress}
      />
    </View>
  )
})

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    story: {
      backgroundColor: theme.colors.background,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
    },
  })
