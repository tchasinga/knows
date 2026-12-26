import { FlatList, ScrollView, SectionList, VirtualizedList } from 'react-native'

function hideIndicators (Component) {
  if (!Component) return
  Component.defaultProps = {
    ...(Component.defaultProps || {}),
    showsVerticalScrollIndicator: false,
    showsHorizontalScrollIndicator: false
  }
}

hideIndicators(ScrollView)
hideIndicators(FlatList)
hideIndicators(SectionList)
hideIndicators(VirtualizedList)
