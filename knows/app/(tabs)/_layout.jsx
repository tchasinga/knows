import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui'
import BottomTabBar, { CreateTab, TabItem } from '../../components/BottomTabBar'

export default function TabsLayout () {
  return (
    <Tabs>
      <TabSlot />
      <TabList asChild>
        <BottomTabBar>
          <TabTrigger name='index' href='/' asChild>
            <TabItem icon='home-outline' activeIcon='home' label='Home' />
          </TabTrigger>
          <TabTrigger name='create' href='/create' asChild>
            <CreateTab />
          </TabTrigger>
          <TabTrigger name='profile' href='/profile' asChild>
            <TabItem icon='person-outline' activeIcon='person' label='Profile' />
          </TabTrigger>
        </BottomTabBar>
      </TabList>
    </Tabs>
  )
}
