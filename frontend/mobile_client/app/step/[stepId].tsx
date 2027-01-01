import { useLocalSearchParams } from 'expo-router'
import { StepDetailScreen } from '../../src/components/feed/step-detail/StepDetailScreen'

export default function StepRoute() {
  const { stepId } = useLocalSearchParams<'/step/[stepId]'>()

  // The key starts afresh when the route changes to another step.
  return <StepDetailScreen key={stepId} stepId={stepId} />
}
