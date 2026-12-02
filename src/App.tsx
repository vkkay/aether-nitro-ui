import { Platform } from 'nitro-ui-core'
import { createBottomTabNavigator, NavigationContainer } from 'nitro-ui-navigation'
import chartIcon from './assets/icons/chart.svg'
import cpuIcon from './assets/icons/cpu.svg'
import walletIcon from './assets/icons/wallet.svg'
import { EngineLabScreen } from './screens/EngineLabScreen'
import { MarketsTabNavigator } from './screens/MarketsScreen'
import { PortfolioTabNavigator } from './screens/PortfolioScreen'

const Tab = createBottomTabNavigator()

export function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator>
        <Tab.Screen
          name="Portfolio"
          component={PortfolioTabNavigator}
          options={{
            title: '资产',
            tabBarIcon: Platform.select({
              ios: { sfSymbol: 'creditcard.fill' },
              android: walletIcon,
            }),
          }}
        />
        <Tab.Screen
          name="Markets"
          component={MarketsTabNavigator}
          options={{
            title: '行情',
            tabBarIcon: Platform.select({
              ios: { sfSymbol: 'chart.line.uptrend.xyaxis' },
              android: chartIcon,
            }),
          }}
        />
        <Tab.Screen
          name="Engine"
          component={EngineLabScreen}
          options={{
            title: '引擎',
            tabBarIcon: Platform.select({
              ios: { sfSymbol: 'cpu' },
              android: cpuIcon,
            }),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  )
}
