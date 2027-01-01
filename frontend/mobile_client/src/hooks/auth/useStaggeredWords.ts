import { useEffect, useState } from 'react'
import { useReducedMotion } from 'react-native-reanimated'

const DELAY_BETWEEN_WORDS_MS = 80

const splitIntoWords = (username: string) => username.split('_').filter(Boolean)

/** The words of a username. When it changes, they swap one after another. */
export const useStaggeredWords = (username: string): string[] => {
  const isReducedMotion = useReducedMotion()
  const [shownWords, setShownWords] = useState(() => splitIntoWords(username))

  useEffect(() => {
    const newWords = splitIntoWords(username)

    if (isReducedMotion) {
      setShownWords(newWords)
      return
    }

    const timers = newWords.map((_, swappedIndex) =>
      setTimeout(
        () =>
          setShownWords((previousWords) =>
            newWords.map((newWord, index) =>
              index <= swappedIndex ? newWord : (previousWords[index] ?? newWord)
            )
          ),
        swappedIndex * DELAY_BETWEEN_WORDS_MS
      )
    )

    return () => timers.forEach(clearTimeout)
  }, [username, isReducedMotion])

  return shownWords
}
