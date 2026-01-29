import { useState } from 'react'
import { View, Text, Button } from '@tarojs/taro'
import './index.scss'

function Index () {
  const [count, setCount] = useState(0)
  
  const handleIncrement = () => {
    setCount(count + 1)
  }
  
  const handleDecrement = () => {
    if (count > 0) {
      setCount(count - 1)
    }
  }
  
  return (
    <View className="index">
      <View className="container">
        <Text className="title">Taro小程序示例</Text>
        <Text className="count">当前计数: {count}</Text>
        <View className="buttons">
          <Button className="btn" onClick={handleIncrement}>增加计数</Button>
          <Button className="btn" onClick={handleDecrement}>减少计数</Button>
        </View>
        <Text className="desc">这是一个基于Taro框架的微信小程序示例</Text>
      </View>
    </View>
  )
}

export default Index
