import { useCallback, useState } from 'react'
import type { LayoutChangeEvent } from 'react-native'

/** The size of the view that gets `onLayout`. Zero until it is laid out. */
export const useMeasuredSize = () => {
  const [size, setSize] = useState({ width: 0, height: 0 })

  const onLayout = useCallback(({ nativeEvent }: LayoutChangeEvent) => {
    const { width, height } = nativeEvent.layout
    setSize({ width, height })
  }, [])

  return { ...size, onLayout }
}
