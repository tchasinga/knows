import { View, Text, FlatList, ActivityIndicator } from 'react-native'
import { useCallback, useEffect, useState } from 'react'
import useAuthStore from '../../store/authStore.js'
import { Image } from 'expo-image'
import Ionicons from '@expo/vector-icons/Ionicons'
import COLORS from '../../constant/colors.js'
import { listBooks } from '../../lib/api/books'

export default function Index () {
  const { token } = useAuthStore()
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const fetchBooks = useCallback(async (pageNumber = 1, isRefreshing = false) => {
    if (!token) {
      setLoading(false)
      setRefreshing(false)
      return
    }

    try {
      if (isRefreshing) {
        setRefreshing(true)
      } else if (pageNumber === 1) {
        setLoading(true)
      }

      const data = await listBooks(token, pageNumber, 3)

      if (isRefreshing) {
        setBooks(data.books)
      } else {
        setBooks(prevBooks => {
          const newBooks = data.books.filter(
            newBook => !prevBooks.some(book => book._id === newBook._id)
          )
          return [...prevBooks, ...newBooks]
        })
      }

      setHasMore(pageNumber < data.totalPages)
      setPage(pageNumber)
    } catch (error) {
      console.error('Failed to fetch books:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [token])

  const handleLoadMore = async () => {
    if (!loading && hasMore) {
      await fetchBooks(page + 1)
    }
  }

  const handleRefresh = async () => {
    setBooks([])
    setPage(1)
    setHasMore(true)
    await fetchBooks(1, true)
  }

  const renderRating = rating => {
    const stars = []
    for (let i = 0; i < 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i < rating ? 'star' : 'star-outline'}
          size={16}
          color={i < rating ? '#f4b400' : COLORS.textSecondary}
          style={{ marginRight: 2 }}
        />
      )
    }
    return stars
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchBooks()
    }, 0)
    return () => clearTimeout(timeoutId)
  }, [fetchBooks])

  const renderItem = ({ item }) => (
    <View
      className='mb-5 rounded-2xl border border-line bg-card p-4'
      style={{
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3
      }}
    >
      <View className='mb-3 flex-row items-center justify-between'>
        <View className='flex-row items-center'>
          <Image
            source={{ uri: item.user?.profilepic }}
            style={{ width: 36, height: 36, borderRadius: 18, marginRight: 10 }}
            contentFit='cover'
          />
          <Text className='text-[15px] font-semibold text-textPrimary'>{item.user?.name}</Text>
        </View>
      </View>
      <View className='mb-3 h-[200px] w-full overflow-hidden rounded-xl bg-line'>
        <Image
          source={{ uri: item.image }}
          style={{ width: '100%', height: '100%' }}
          contentFit='cover'
        />
      </View>

      <View className='p-1'>
        <Text className='mb-1.5 text-lg font-bold text-textPrimary'>{item.title}</Text>
        <View className='mb-2 flex-row'>{renderRating(item.rating)}</View>
        <Text className='mb-2 text-sm leading-5 text-textDark'>{item.caption}</Text>
        <Text className='text-xs text-textSecondary'>
          Shared on {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
    </View>
  )

  return (
    <View className='flex-1 bg-background'>
      <FlatList
        data={books}
        renderItem={renderItem}
        keyExtractor={(item, index) => item._id || index.toString()}
        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        ListHeaderComponent={
          <View className='mb-5 items-center'>
            <Text className='mb-2 text-2xl tracking-wide text-primary'>Knowledge 🤓</Text>
            <Text className='text-center text-sm text-textSecondary'>
              Discover new books and share your thoughts
            </Text>
          </View>
        }
        ListFooterComponent={
          hasMore && books.length > 0 ? (
            <ActivityIndicator
              className='my-5'
              size='small'
              color={COLORS.primary}
            />
          ) : null
        }
      />

      {loading && (
        <View className='flex-1 items-center justify-center'>
          <ActivityIndicator size='small' color={COLORS.primary} />
        </View>
      )}
    </View>
  )
}
