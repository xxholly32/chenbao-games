// A map stores the order of the 16 property IDs, never copies of their artwork or rules.
export const START_MONEY = 1500
export const BONUS = 150
export const amounts = [1000, 1500, 2500]
export const validMoney = (n) => Number.isSafeInteger(n) && n >= 500 && n <= 10000
export const people = ['橘子', '泡泡', '团团', '桃桃']
export const colours = ['#f65c52', '#2188ee', '#13ae82', '#9c62e6']
export const district = [
  '#ff7267',
  '#ffa044',
  '#ffca33',
  '#96d13d',
  '#26cbb7',
  '#549dfa',
  '#ab81ef',
  '#fc83b1',
]
export const stages = ['原址', '商铺', '酒店']
export const format = (n) => n.toLocaleString('en-US')
const buildings = [
  '椰林屋',
  '面包坊',
  '日光旅店',
  '鲜橙吧',
  '咖啡屋',
  '金沙屋',
  '花园小筑',
  '风车坊',
  '鲜鱼铺',
  '海湾钟楼',
  '蓝湾别墅',
  '海洋馆',
  '紫藤庄园',
  '星光城堡',
  '冰淇淋屋',
  '珊瑚酒店',
]
const specials = {
  start: ['起点', 'i8', `每次经过或停在起点，领取 ${BONUS} 金币。`],
  bottle: ['漂流瓶', 'e0', '捞起一封漂流信，有惊喜也有意外。12 封信抽完再洗牌。'],
  chest: ['藏宝湾', 'e7', '从 3 个宝箱中选一个，可能开出金币、免租券或免费建造券。'],
  bank: ['银行', 'i11', '领取 80 金币利息，再取走海盗船累积的全部宝藏。'],
  storm: ['暴风雨', 'e1', '修船费 120 金币。名下每建一层，还要多付 30 金币修缮费。'],
  works: ['建筑队', 'e2', '领 1 张建造券。下次建商铺或酒店自动免费，没有地产也能保留。'],
  plane: ['机场', 'i10', `直接飞回起点，领取 ${BONUS} 金币。`],
  fish: ['钓鱼台', 'e3', '等浮标划过绿区时收竿。钓上金鱼得 180，普通鱼得 70，空竿付 40。'],
  duel: ['对决场', 'e4', '与另一位在场玩家比点数。点数高的收取对方 200 金币，平局各自保留金币。'],
  beach: ['度假岛', 'i9', '领取 1 张免租券。下次走到别人的地产自动免付整笔租金。'],
  pirate: ['海盗船', 'e5', '海盗收走 160 金币存进宝藏池。下一个停在银行的人可以全部取走。'],
  wheel: ['幸运转盘', 'e6', '转动六色转盘，可能得到金币或建造券，也可能要支付一笔费用。'],
}
const positions = [
  'start',
  0,
  1,
  'bottle',
  2,
  3,
  'chest',
  'bank',
  4,
  5,
  'storm',
  6,
  7,
  'works',
  'plane',
  8,
  9,
  'fish',
  10,
  11,
  'duel',
  'beach',
  12,
  13,
  'pirate',
  14,
  15,
  'wheel',
]
export const legacyLayout = buildings.map((_, i) => i)
export function validLayout(a) {
  return Array.isArray(a) && a.length === 16 && legacyLayout.every((i) => a.includes(i))
}
export function shuffled(values, random = Math.random) {
  const a = [...values]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
// Each half of the island gets one site of every colour. Every side gets
// two less expensive and two more expensive properties. Never group a pair.
export function shuffleLayout(random = Math.random) {
  const first = Array.from({ length: 8 }, (_, i) => i * 2 + Number(random() < 0.5))
  function half(list) {
    const low = shuffled(list.slice(0, 4), random),
      high = shuffled(list.slice(4), random)
    return [0, 2].flatMap((i) => shuffled([...low.slice(i, i + 2), ...high.slice(i, i + 2)], random))
  }
  const a = half(first)
  for (let n = 0; n < 30; n++) {
    const b = half(first.map((i) => i ^ 1))
    if (b.every((v, i) => Math.abs(a.indexOf(v ^ 1) - i) <= 5)) return a.concat(b)
  }
  return a.concat(a.map((i) => i ^ 1))
}
const maps = new WeakMap()
export function mapFor(layout) {
  if (maps.has(layout)) return maps.get(layout)
  const map = positions.map((entry, index) => {
    if (typeof entry === 'string') {
      const [name, art, detail] = specials[entry]
      return { index, type: entry, name, art, detail }
    }
    const id = layout[entry],
      price = 160 + id * 20
    return {
      index,
      type: 'lot',
      id,
      name: buildings[id],
      art: 'b' + id,
      group: Math.floor(id / 2),
      price,
      rent: price / 2,
    }
  })
  for (const tile of map)
    if (tile.type === 'lot') tile.partner = map.find((t) => t.id === (tile.id ^ 1)).index
  maps.set(layout, map)
  return map
}
export const track = mapFor(legacyLayout)
export const boardFor = (s) => mapFor(s.layout)
export const lands = (s, id) => boardFor(s).filter((t) => s.owners[t.index] === id)
export const paired = (s, t) =>
  t.type === 'lot' && s.owners[t.index] !== null && s.owners[t.partner] === s.owners[t.index]
export const floors = (s, id) => lands(s, id).reduce((n, t) => n + s.levels[t.index], 0)
export const rent = (s, t, level = s.levels[t.index]) =>
  t.rent * [1, 2, 4][level] * (paired(s, t) ? 2 : 1)
export const cost = (s, t) => (s.players[s.turn].plans ? 0 : t.price / 2)
export const resale = (s, t) => t.price + Math.floor(s.invested[t.index] / 2)
export const total = (s, id) =>
  s.players[id].cash + lands(s, id).reduce((sum, t) => sum + resale(s, t), 0)
export const living = (s) => s.players.map((p, i) => i).filter((i) => !s.players[i].out)
export const willEnd = (s) => living(s).length === 1
export const order = (s) => [...living(s), ...s.eliminated.slice().reverse()]
