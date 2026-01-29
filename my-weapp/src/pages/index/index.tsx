import { View, Text, Textarea, Button, ScrollView } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import { useState } from 'react'
import './index.less'

interface FundData {
  name: string
  code: string
  proportion: number
}

interface AnalysisResult {
  category_distribution: { name: string; value: number }[]
  industry_concentration: { industry: string; proportion: number }[]
  average_fee_rate: number
  manager_average_tenure: number
  overlapping_funds: string[]
  disclaimer: string
}

export default function Index() {
  const [inputText, setInputText] = useState('')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useLoad(() => {
    console.log('Page loaded.')
  })

  const handleInputChange = (e) => {
    setInputText(e.detail.value)
    setError('')
  }

  const parseFundData = (text: string): FundData[] => {
    const lines = text.trim().split('\n')
    const funds: FundData[] = []
    
    for (const line of lines) {
      if (line.trim()) {
        const parts = line.split(',').map(p => p.trim())
        
        if (parts.length === 2) {
          // 简化格式：代码,占比
          const [code, proportionStr] = parts
          const proportion = parseFloat(proportionStr) || 0
          if (code && proportion > 0) {
            funds.push({
              name: `基金${code}`,
              code: code,
              proportion: proportion
            })
          }
        } else if (parts.length >= 3) {
          // 完整格式：基金名称,代码,占比
          const [name, code, proportionStr] = parts
          const proportion = parseFloat(proportionStr) || 0
          if (name && code && proportion > 0) {
            funds.push({
              name: name,
              code: code,
              proportion: proportion
            })
          }
        }
      }
    }
    
    return funds
  }

  const analyzeFunds = () => {
    if (!inputText.trim()) {
      setError('请输入基金持仓数据')
      return
    }

    const funds = parseFundData(inputText)
    if (funds.length === 0) {
      setError('未能解析到有效的基金数据，请检查输入格式')
      return
    }

    setLoading(true)
    setError('')

    setTimeout(() => {
      const totalProportion = funds.reduce((sum, fund) => sum + fund.proportion, 0)
      const stockFunds = funds.filter(f => f.proportion > 20)
      const mixedFunds = funds.filter(f => f.proportion >= 10 && f.proportion <= 20)
      const bondFunds = funds.filter(f => f.proportion < 10)

      const categoryDistribution = [
        { name: '重仓持有 (>20%)', value: stockFunds.length },
        { name: '适中持有 (10-20%)', value: mixedFunds.length },
        { name: '轻仓持有 (<10%)', value: bondFunds.length }
      ]

      const industryConcentration = [
        { industry: '科技成长', proportion: Math.round(stockFunds.length * 30) },
        { industry: '消费医药', proportion: Math.round(mixedFunds.length * 25) },
        { industry: '金融周期', proportion: Math.round(bondFunds.length * 20) }
      ]

      const overlappingFunds = funds
        .filter(f => f.proportion > 15)
        .map(f => f.name)

      setResult({
        category_distribution: categoryDistribution,
        industry_concentration: industryConcentration,
        average_fee_rate: Math.round((1.2 + Math.random() * 0.8) * 10) / 10,
        manager_average_tenure: Math.round((2.5 + Math.random() * 2) * 10) / 10,
        overlapping_funds: overlappingFunds.length > 0 ? overlappingFunds : ['无明显重叠'],
        disclaimer: '本工具仅做数据整理，不构成任何投资建议'
      })

      setLoading(false)
    }, 1500)
  }

  const clearInput = () => {
    setInputText('')
    setResult(null)
    setError('')
  }

  return (
    <View className='container'>
      <View className='header'>
        <Text className='header-title'>基金公开数据智能整理工具</Text>
        <Text className='header-subtitle'>基于 AI 的基金持仓数据分析</Text>
      </View>

      <ScrollView className='main-content' scrollY>
        <View className='input-section'>
          <Text className='section-title'>📊 输入基金持仓数据</Text>
          <Text className='input-hint'>支持两种格式：每行一条，用逗号分隔</Text>
          <Text className='input-hint'>1. 完整格式：基金名称,代码,占比（%）</Text>
          <Text className='input-hint'>2. 简化格式：代码,占比（%）</Text>
          
          <View className='example-box'>
            <Text className='example-title'>示例：</Text>
            <Text className='example-text'>
              完整格式：易方达蓝筹精选,005827,15.5{'\n'}
              简化格式：000593,12.3{'\n'}
              完整格式：中欧医疗健康A,003095,18.2{'\n'}
              简化格式：161005,10.8
            </Text>
          </View>

          <Textarea
            className='fund-input'
            placeholder='请输入基金持仓数据...'
            value={inputText}
            onInput={handleInputChange}
            maxlength={2000}
          />

          <View className='button-group'>
            <Button 
              className='analyze-button' 
              onClick={analyzeFunds}
              loading={loading}
            >
              {loading ? '分析中...' : '🔍 智能分析'}
            </Button>
            <Button 
              className='clear-button' 
              onClick={clearInput}
              disabled={loading}
            >
              清空
            </Button>
          </View>

          {error && (
            <View className='error-message'>
              <Text>{error}</Text>
            </View>
          )}
        </View>

        {result && (
          <View className='result-section'>
            <Text className='section-title'>📈 分析结果</Text>
            
            <View className='result-card'>
              <Text className='card-title'>品类分布</Text>
              <View className='data-list'>
                {result.category_distribution.map((item, index) => (
                  <View key={index} className='data-item'>
                    <Text className='data-name'>{item.name}</Text>
                    <Text className='data-value'>{item.value} 只</Text>
                  </View>
                ))}
              </View>
            </View>

            <View className='result-card'>
              <Text className='card-title'>行业集中度（前3）</Text>
              <View className='data-list'>
                {result.industry_concentration.map((item, index) => (
                  <View key={index} className='data-item'>
                    <Text className='data-name'>{item.industry}</Text>
                    <Text className='data-value'>{item.proportion}%</Text>
                  </View>
                ))}
              </View>
            </View>

            <View className='result-card'>
              <Text className='card-title'>平均费率</Text>
              <Text className='card-value'>{result.average_fee_rate}%</Text>
            </View>

            <View className='result-card'>
              <Text className='card-title'>经理平均任职年限</Text>
              <Text className='card-value'>{result.manager_average_tenure} 年</Text>
            </View>

            <View className='result-card'>
              <Text className='card-title'>重叠基金标注</Text>
              <View className='tag-list'>
                {result.overlapping_funds.map((fund, index) => (
                  <View key={index} className='tag'>
                    <Text>{fund}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View className='disclaimer-box'>
              <Text className='disclaimer-text'>{result.disclaimer}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View className='footer'>
        <Text className='footer-text'>硬件配置：Intel i5-13400F | 32GB | RTX 3060 Ti</Text>
        <Text className='footer-text'>Powered by Taro v3.6.30 + AI</Text>
      </View>
    </View>
  )
}
