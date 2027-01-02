import { useLocalSearchParams } from 'expo-router'
import { PartnerAppScreen } from '../../src/components/communities/PartnerAppScreen'

export default function PartnerAppRoute() {
  const { source } = useLocalSearchParams<{ source: string }>()

  // The key starts afresh, with all languages, when the route changes to another app.
  return <PartnerAppScreen key={source} source={source} />
}
