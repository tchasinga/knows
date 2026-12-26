import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui'
import BottomTabBar, { TabItem } from '../../components/BottomTabBar'
import useNotificationStore from '../../store/notificationStore'

export default function TabsLayout () {
  const unreadCount = useNotificationStore(state => state.unreadCount)

  return (
    <Tabs>
      <TabSlot />
      <TabList asChild>
        <BottomTabBar>
          <TabTrigger name='index' href='/' asChild>
            <TabItem label='Home' />
          </TabTrigger>
          <TabTrigger name='network' href='/network' asChild>
            <TabItem label='Network' />
          </TabTrigger>
          <TabTrigger name='create' href='/create' asChild>
            <TabItem label='Create' />
          </TabTrigger>
          <TabTrigger name='messages' href='/messages' asChild>
            <TabItem label='Messages' />
          </TabTrigger>
          <TabTrigger name='notifications' href='/notifications' asChild>
            <TabItem label='Notifications' badge={unreadCount} />
          </TabTrigger>
        </BottomTabBar>
      </TabList>
    </Tabs>
  )
}
