import { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl
} from 'react-native'
import useAuthStore from '../../store/authStore.js'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Image } from 'expo-image'
import COLORS from '../../constant/colors.js'
import { deleteBook, listUserBooks } from '../../lib/api/books'

export default function Profile () {
  const { user, logout, token } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [books, setBooks] = useState([])

  const handleLogout = () => {
    logout()
  }

  const fetchUserBooks = useCallback(async () => {
    if (!token || !user?._id) {
      setLoading(false)
      setRefreshing(false)
      return
    }

    try {
      const data = await listUserBooks(token)
      setBooks(data.books || [])
    } catch (error) {
      console.error('Error fetching books:', error.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [token, user?._id])

  const handleDeleteBook = async bookId => {
    try {
      await deleteBook(token, bookId)
      setBooks(books.filter(book => book._id !== bookId))
    } catch (error) {
      console.error('Error deleting book:', error)
    }
  }

  const onRefresh = () => {
    setRefreshing(true)
    fetchUserBooks()
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchUserBooks()
    }, 0)
    return () => clearTimeout(timeoutId)
  }, [fetchUserBooks])

  if (loading && !refreshing) {
    return (
      <View className='flex-1 items-center justify-center bg-background'>
        <ActivityIndicator size='large' color={COLORS.primary} />
      </View>
    )
  }

  const renderBookItem = ({ item }) => (
    <View
      className='mb-3 flex-row rounded-xl border border-line bg-card p-3'
      style={{
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2
      }}
    >
      <Image
        source={{ uri: item.image }}
        style={{ width: 70, height: 100, borderRadius: 8, marginRight: 12 }}
        contentFit='cover'
      />
      <View className='flex-1 justify-between'>
        <Text className='mb-1 text-base font-semibold text-textPrimary'>{item.title}</Text>
        <Text className='mb-1 flex-1 text-sm text-textDark' numberOfLines={2}>
          {item.caption}
        </Text>
        <Text className='text-xs text-textSecondary'>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
      </View>
      <TouchableOpacity
        className='justify-center p-2'
        onPress={() => handleDeleteBook(item._id)}
      >
        <Ionicons name='trash-outline' size={24} color='#ef4444' />
      </TouchableOpacity>
    </View>
  )

  return (
    <View className='flex-1 bg-background p-4 pb-[120px]'>
      <View
        className='mb-4 flex-row items-center rounded-2xl border border-line bg-card p-4'
        style={{
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3
        }}
      >
        <Image
          source={{ uri: user?.profilepic }}
          style={{ width: 80, height: 80, borderRadius: 40, marginRight: 16 }}
          contentFit='cover'
        />
        <View className='flex-1'>
          <Text className='mb-1 text-xl font-bold text-textPrimary'>{user?.name}</Text>
          <Text className='mb-1 text-sm text-textSecondary'>{user?.email}</Text>
          <Text className='text-xs text-textSecondary'>
            Member since: {new Date(user?.createdAt).toLocaleDateString()}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        className='mb-6 flex-row items-center justify-center rounded-xl bg-primary p-3'
        style={{
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2
        }}
        onPress={handleLogout}
      >
        <Ionicons name='log-out-outline' size={20} color={COLORS.white} />
        <Text className='ml-2 font-semibold text-white'>Logout</Text>
      </TouchableOpacity>

      <View className='mb-4 flex-row items-center justify-between'>
        <Text className='text-lg font-bold text-textPrimary'>My Books</Text>
        <Text className='text-sm text-textSecondary'>{books.length} books</Text>
      </View>

      {books.length > 0 ? (
        <FlatList
          data={books}
          renderItem={renderBookItem}
          keyExtractor={item => item._id}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.primary]}
            />
          }
        />
      ) : (
        <View className='mt-5 items-center justify-center p-10'>
          <Ionicons
            name='book-outline'
            size={48}
            color={COLORS.textSecondary}
          />
          <Text className='mb-5 mt-4 text-center text-base font-semibold text-textPrimary'>
            You have not added any books yet
          </Text>
          <TouchableOpacity
            className='rounded-xl bg-primary px-5 py-3'
            style={{
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 2
            }}
          >
            <Text className='text-sm font-semibold text-white'>Add Your First Book</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}
