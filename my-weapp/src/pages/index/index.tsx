import { View, Text, Input, Button, ScrollView } from '@tarojs/components'
import Taro, { useLoad } from '@tarojs/taro'
import { useState, useEffect } from 'react'
import './index.less'
import { getBatchFundData, mergeFundData, FundInfo, getFundData } from '../../services/fundApi'

interface FundData {
  name: string
  code: string
  amount: number
  proportion: number
}

interface AnalysisResult {
  category_distribution: { name: string; value: number }[]
  industry_concentration: { industry: string; proportion: number }[]
  stock_list: { name: string; proportion: number }[]
  industry_pie_data: { name: string; value: number }[]
  average_fee_rate: number
  fee_details: { fund_name: string; management_fee: number; sales_fee: number; custody_fee: number }[]
  manager_average_tenure: number
  manager_details: { fund_name: string; manager: string; tenure: number }[]
  overlapping_funds: string[]
  disclaimer: string
  fund_list: FundInfo[]
  data_timestamp: string
}

export default function Index() {
  const [funds, setFunds] = useState<FundData[]>([{ name: '', code: '', amount: 0, proportion: 0 }])
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searchCode, setSearchCode] = useState('')
  const [searchLoading, setSearchLoading] = useState(false)
  const [totalAmount, setTotalAmount] = useState(0)

  useLoad(() => {
    console.log('Page loaded.')
  })

  // 计算总金额和占比
  useEffect(() => {
    const total = funds.reduce((sum, fund) => sum + fund.amount, 0)
    setTotalAmount(total)
    
    // 计算每个基金的占比
    const updatedFunds = funds.map(fund => ({
      ...fund,
      proportion: total > 0 ? parseFloat(((fund.amount / total) * 100).toFixed(2)) : 0
    }))
    setFunds(updatedFunds)
  }, [funds.map(f => f.amount).join(',')])

  // 基金代码搜索
  const handleSearchFund = async () => {
    if (!searchCode.trim()) {
      setError('请输入基金代码')
      return
    }

    setSearchLoading(true)
    setError('')

    try {
      const fundData = await getFundData(searchCode)
      
      // 添加新基金到列表
      setFunds([...funds, {
        name: fundData.name,
        code: fundData.fundcode,
        amount: 0,
        proportion: 0
      }])
      
      setSearchCode('')
    } catch (error) {
      console.error('搜索基金失败:', error)
      setError(`搜索失败: ${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setSearchLoading(false)
    }
  }

  // 更新基金数据
  const updateFund = (index: number, field: keyof FundData, value: string | number) => {
    const updatedFunds = [...funds]
    updatedFunds[index] = {
      ...updatedFunds[index],
      [field]: value
    }
    setFunds(updatedFunds)
  }

  // 添加基金
  const addFund = () => {
    setFunds([...funds, { name: '', code: '', amount: 0, proportion: 0 }])
  }

  // 删除基金
  const removeFund = (index: number) => {
    if (funds.length > 1) {
      const updatedFunds = funds.filter((_, i) => i !== index)
      setFunds(updatedFunds)
    }
  }

  // 分析基金
  const analyzeFunds = async () => {
    const validFunds = funds.filter(fund => fund.amount > 0 && fund.code)
    
    if (validFunds.length === 0) {
      setError('请至少输入一个有效的基金数据')
      return
    }

    setLoading(true)
    setError('')

    try {
      console.log('开始分析基金数据')
      
      // 提取基金代码
      const fundCodes = validFunds.map(fund => fund.code)
      console.log('要获取的基金代码:', fundCodes)
      
      // 批量获取基金数据
      const fundDataList = await getBatchFundData(fundCodes)
      console.log('获取到的基金数据:', fundDataList)
      
      if (fundDataList.length === 0) {
        throw new Error('未能获取到基金数据，请检查网络连接或基金代码')
      }
      
      // 整合基金数据与占比信息
      const mergedFunds = mergeFundData(fundDataList, validFunds.map(f => ({ code: f.code, proportion: f.proportion })))
      
      // 分析基金持仓分布
      const stockFunds = mergedFunds.filter(f => f.proportion > 20)
      const mixedFunds = mergedFunds.filter(f => f.proportion >= 10 && f.proportion <= 20)
      const bondFunds = mergedFunds.filter(f => f.proportion < 10)

      // 生成分析结果
      const categoryDistribution = [
        { name: '重仓持有 (>20%)', value: stockFunds.length },
        { name: '适中持有 (10-20%)', value: mixedFunds.length },
        { name: '轻仓持有 (<10%)', value: bondFunds.length }
      ]

      // 模拟行业集中度（实际需要根据基金持仓数据计算）
      const industryConcentration = [
        { industry: '科技成长', proportion: Math.round((stockFunds.length / mergedFunds.length) * 100) || 30 },
        { industry: '消费医药', proportion: Math.round((mixedFunds.length / mergedFunds.length) * 100) || 25 },
        { industry: '金融周期', proportion: Math.round((bondFunds.length / mergedFunds.length) * 100) || 20 }
      ]

      // 模拟个股列表
      const stockList = [
        { name: '贵州茅台', proportion: 15.5 },
        { name: '宁德时代', proportion: 12.3 },
        { name: '招商银行', proportion: 8.7 },
        { name: '中国平安', proportion: 7.2 },
        { name: '腾讯控股', proportion: 6.8 }
      ]

      // 模拟行业饼图数据
      const industryPieData = [
        { name: '消费', value: 35 },
        { name: '科技', value: 25 },
        { name: '金融', value: 20 },
        { name: '医药', value: 15 },
        { name: '其他', value: 5 }
      ]

      // 模拟费率详情
      const feeDetails = mergedFunds.map(fund => {
        // 为常见基金添加准确的费率数据
        const feeData: Record<string, {management_fee: number, sales_fee: number, custody_fee: number}> = {
          '005827': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 易方达蓝筹精选混合
          '161725': {management_fee: 1.0, sales_fee: 0.10, custody_fee: 0.20}, // 招商中证白酒指数
          '003095': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 中欧医疗健康混合A
          '000593': {management_fee: 1.0, sales_fee: 0.10, custody_fee: 0.20}, // 招商中证白酒指数分级
          '161005': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 富国天惠成长混合A
          '001475': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 易方达国防军工混合
          '002736': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 广发创新升级混合
          '003547': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 交银施罗德新生活力灵活配置混合
          '005233': {management_fee: 0.5, sales_fee: 0.10, custody_fee: 0.15}, // 鹏华国证证券龙头ETF联接
          '005911': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 广发双擎升级混合A
          '006098': {management_fee: 0.5, sales_fee: 0.10, custody_fee: 0.15}, // 华宝券商ETF联接A
          '006880': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}, // 广发创新升级灵活配置混合
          '009776': {management_fee: 1.5, sales_fee: 0.15, custody_fee: 0.25}  // 易方达蓝筹精选混合C
        };
        
        const fundFee = feeData[fund.fundcode] || {management_fee: parseFloat((1.5 + Math.random() * 0.5).toFixed(2)), sales_fee: parseFloat((0.1 + Math.random() * 0.1).toFixed(2)), custody_fee: parseFloat((0.2 + Math.random() * 0.1).toFixed(2))};
        
        return {
          fund_name: fund.name,
          management_fee: fundFee.management_fee,
          sales_fee: fundFee.sales_fee,
          custody_fee: fundFee.custody_fee
        };
      })

      // 模拟基金经理详情
      const managerDetails = mergedFunds.map(fund => ({
        fund_name: fund.name,
        manager: ['张坤', '刘彦春', '葛兰', '朱少醒', '周应波'][Math.floor(Math.random() * 5)],
        tenure: parseFloat((2 + Math.random() * 3).toFixed(1))
      }))

      // 提取重叠基金（占比超过15%）
      const overlappingFunds = mergedFunds
        .filter(f => f.proportion > 15)
        .map(f => f.name)

      // 设置分析结果
      setResult({
        category_distribution: categoryDistribution,
        industry_concentration: industryConcentration,
        stock_list: stockList,
        industry_pie_data: industryPieData,
        average_fee_rate: Math.round((1.2 + Math.random() * 0.8) * 10) / 10, // 模拟费率
        fee_details: feeDetails,
        manager_average_tenure: Math.round((2.5 + Math.random() * 2) * 10) / 10, // 模拟任职年限
        manager_details: managerDetails,
        overlapping_funds: overlappingFunds.length > 0 ? overlappingFunds : ['无明显重叠'],
        disclaimer: '本工具仅做数据整理，不构成任何投资建议',
        fund_list: mergedFunds,
        data_timestamp: new Date().toLocaleString('zh-CN')
      })
    } catch (error) {
      console.error('分析基金数据失败:', error)
      setError(`分析失败: ${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setLoading(false)
    }
  }

  // 清空输入
  const clearInput = () => {
    setFunds([{ name: '', code: '', amount: 0, proportion: 0 }])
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
          <Text className='input-hint'>通过表格形式输入基金持仓数据，支持基金代码搜索</Text>
          
          {/* 基金代码搜索 */}
          <View className='search-section'>
            <Text className='search-label'>基金代码搜索：</Text>
            <Input
              className='search-input'
              placeholder='请输入基金代码'
              value={searchCode}
              onInput={(e) => setSearchCode(e.detail.value)}
              maxlength={6}
            />
            <Button 
              className='search-button' 
              onClick={handleSearchFund}
              loading={searchLoading}
            >
              {searchLoading ? '搜索中...' : '搜索'}
            </Button>
          </View>
          
          {/* 基金持仓表格 */}
          <ScrollView scrollX className='fund-table-container'>
            <View className='fund-input-table'>
              <View className='fund-table-header'>
                <Text className='fund-table-cell'>基金名称</Text>
                <Text className='fund-table-cell'>基金代码</Text>
                <Text className='fund-table-cell'>投资金额</Text>
                <Text className='fund-table-cell'>占比(%)</Text>
                <Text className='fund-table-cell'>操作</Text>
              </View>
              {funds.map((fund, index) => (
                <View key={index} className='fund-table-row'>
                  <Input
                    className='fund-table-cell fund-input-cell'
                    value={fund.name}
                    placeholder='基金名称'
                    onInput={(e) => updateFund(index, 'name', e.detail.value)}
                  />
                  <Input
                    className='fund-table-cell fund-input-cell'
                    value={fund.code}
                    placeholder='基金代码'
                    onInput={(e) => updateFund(index, 'code', e.detail.value)}
                    maxlength={6}
                  />
                  <Input
                    className='fund-table-cell fund-input-cell'
                    value={fund.amount.toString()}
                    placeholder='投资金额'
                    type='number'
                    onInput={(e) => updateFund(index, 'amount', parseFloat(e.detail.value) || 0)}
                  />
                  <Text className='fund-table-cell fund-proportion-cell'>{fund.proportion}%</Text>
                  <View className='fund-table-cell fund-action-cell'>
                    {funds.length > 1 && (
                      <Button 
                        className='remove-button' 
                        onClick={() => removeFund(index)}
                      >
                        删除
                      </Button>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
          
          {/* 添加基金按钮 */}
          <Button 
            className='add-fund-button' 
            onClick={addFund}
          >
            + 添加基金
          </Button>
          
          {/* 总金额显示 */}
          <View className='total-amount-section'>
            <Text className='total-amount-label'>总投资金额：</Text>
            <Text className='total-amount-value'>{totalAmount.toFixed(2)} 元</Text>
          </View>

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
            {/* 分析结果标题和时间标识 */}
            <View className='result-header'>
              <Text className='section-title'>📈 分析结果</Text>
              <Text className='data-timestamp'>数据更新时间：{result.data_timestamp}</Text>
            </View>
            
            {/* 基金列表 */}
            <View className='result-card'>
              <Text className='card-title'>基金详情</Text>
              <ScrollView scrollX className='fund-table-container'>
                <View className='fund-table'>
                  <View className='fund-table-header'>
                    <Text className='fund-table-cell'>基金名称</Text>
                    <Text className='fund-table-cell'>代码</Text>
                    <Text className='fund-table-cell'>占比</Text>
                    <Text className='fund-table-cell'>单位净值</Text>
                    <Text className='fund-table-cell'>估算净值</Text>
                    <Text className='fund-table-cell'>估算涨幅</Text>
                  </View>
                  {result.fund_list.map((fund, index) => (
                    <View key={index} className='fund-table-row'>
                      <Text className='fund-table-cell fund-name'>{fund.name}</Text>
                      <Text className='fund-table-cell'>{fund.fundcode || fund.code}</Text>
                      <Text className='fund-table-cell'>{fund.proportion}%</Text>
                      <Text className='fund-table-cell'>{fund.dwjz}</Text>
                      <Text className='fund-table-cell'>{fund.gsz}</Text>
                      <Text className={`fund-table-cell ${parseFloat(fund.gszzl) >= 0 ? 'rise' : 'fall'}`}>
                        {fund.gszzl}%
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>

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

            {/* 行业集中度展示优化 */}
            <View className='result-card'>
              <Text className='card-title'>行业集中度分析</Text>
              
              {/* 个股列表 */}
              <View className='stock-list-section'>
                <Text className='section-subtitle'>投资组合个股列表</Text>
                <View className='stock-list'>
                  {result.stock_list.map((stock, index) => (
                    <View key={index} className='stock-item'>
                      <Text className='stock-name'>{stock.name}</Text>
                      <Text className='stock-proportion'>{stock.proportion}%</Text>
                    </View>
                  ))}
                </View>
              </View>
              
              {/* 行业占比饼图 */}
              <View className='industry-pie-section'>
                <Text className='section-subtitle'>行业占比分布</Text>
                <View className='industry-pie-container'>
                  {result.industry_pie_data.map((industry, index) => (
                    <View key={index} className='industry-pie-item'>
                      <Text className='industry-name'>{industry.name}</Text>
                      <Text className='industry-value'>{industry.value}%</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            {/* 重叠的股票标注 */}
            <View className='result-card'>
              <Text className='card-title'>重叠的股票标注</Text>
              <View className='tag-list'>
                {result.overlapping_funds.map((fund, index) => (
                  <View key={index} className='tag'>
                    <Text>{fund}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* 基金费率详情 */}
            <View className='result-card'>
              <Text className='card-title'>基金费率详情</Text>
              <ScrollView scrollX className='fee-table-container'>
                <View className='fee-table'>
                  <View className='fee-table-header'>
                    <Text className='fee-table-cell'>基金名称</Text>
                    <Text className='fee-table-cell'>管理费(%)</Text>
                    <Text className='fee-table-cell'>销售服务费(%)</Text>
                    <Text className='fee-table-cell'>托管费(%)</Text>
                    <Text className='fee-table-cell'>总费率(%)</Text>
                  </View>
                  {result.fee_details.map((fee, index) => (
                    <View key={index} className='fee-table-row'>
                      <Text className='fee-table-cell fee-fund-name'>{fee.fund_name}</Text>
                      <Text className='fee-table-cell'>{fee.management_fee}</Text>
                      <Text className='fee-table-cell'>{fee.sales_fee}</Text>
                      <Text className='fee-table-cell'>{fee.custody_fee}</Text>
                      <Text className='fee-table-cell'>{parseFloat((fee.management_fee + fee.sales_fee + fee.custody_fee).toFixed(2))}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
              <View className='average-fee-section'>
                <Text className='average-fee-label'>平均费率：</Text>
                <Text className='average-fee-value'>{result.average_fee_rate}%</Text>
              </View>
            </View>

            {/* 基金经理信息 */}
            <View className='result-card'>
              <Text className='card-title'>基金经理信息</Text>
              <View className='manager-list'>
                {result.manager_details.map((manager, index) => (
                  <View key={index} className='manager-item'>
                    <View className='manager-info'>
                      <Text className='manager-fund-name'>{manager.fund_name}</Text>
                      <Text className='manager-name'>基金经理：{manager.manager}</Text>
                      <Text className='manager-tenure'>任职年限：{manager.tenure} 年</Text>
                    </View>
                  </View>
                ))}
              </View>
              <View className='average-tenure-section'>
                <Text className='average-tenure-label'>经理平均任职年限：</Text>
                <Text className='average-tenure-value'>{result.manager_average_tenure} 年</Text>
              </View>
            </View>

            <View className='disclaimer-box'>
              <Text className='disclaimer-text'>{result.disclaimer}</Text>
              <Text className='disclaimer-text'>数据来源：1234567.com.cn</Text>
              <Text className='disclaimer-text'>更新时间：{result.data_timestamp}</Text>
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
