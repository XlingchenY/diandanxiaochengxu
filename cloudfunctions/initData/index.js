const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const DEFAULT_DISHES = [
  { name: '火鸡面', price: 3, category: '主食', desc: '双倍辣，敢不敢试', sort: 1 },
  { name: '泡面', price: 3, category: '主食', desc: '加个蛋，等三分钟', sort: 2 },
  { name: '蛋挞', price: 3, category: '甜品', desc: '两个起，酥皮掉一桌', sort: 3 },
  { name: '奶茶', price: 3, category: '饮品', desc: '波霸多多，快乐加倍', sort: 4 },
  { name: '干脆面', price: 1, category: '夜宵', desc: '捏碎再吃，童年口味', sort: 5 },
  { name: '鸡翅小零食', price: 1, category: '夜宵', desc: '追剧标配，一包不够', sort: 6 },
  { name: '碳牛烧烤', price: 3, category: '夜宵', desc: '炭火烧烤，现烤现吃', sort: 7 },
  { name: '按摩', price: 3, unit: '次', category: '服务', desc: '肩颈二十分钟，按完再睡', sort: 8 },
  { name: '整理房间', price: 2, unit: '次', category: '服务', desc: '顺手把桌面也擦了', sort: 9 },
  { name: '代打', price: 2, unit: '局', category: '服务', desc: '一局，输了不收钱', sort: 10 },
  { name: '代购', price: 1, unit: '次', category: '服务', desc: '跑一趟，要带什么说一声', sort: 11 },
  { name: '看电影', price: 3, unit: '次', category: '服务', desc: '一场电影，爆米花另算', sort: 12 },
  { name: '出去玩', price: 5, unit: '次', category: '服务', desc: '半天时间，去哪儿你定', sort: 13 }
]

exports.main = async () => {
  const countRes = await db.collection('dishes').count()
  if (countRes.total > 0) {
    return { done: false, reason: '菜单已存在，未重复初始化', total: countRes.total }
  }
  const tasks = DEFAULT_DISHES.map(d =>
    db.collection('dishes').add({ data: { ...d, available: true, createdAt: db.serverDate() } })
  )
  await Promise.all(tasks)
  return { done: true, inserted: DEFAULT_DISHES.length }
}
