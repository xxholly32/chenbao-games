import { readFileSync } from 'node:fs'
import { buildGame } from '@chenbao/toolkit'

await buildGame({
  name: '象棋小侠',
  description: '和果果一起闯过 38 关，学走棋、练战术。',
  themeColor: '#086862',
  startUrl: './?app=ipad',
  styles: ['game', 'world', 'install'],
  images: ['scene.webp', 'world.webp', 'world2.webp', 'world3.webp', 'world4.webp', 'panda.webp'],
  thirdPartyLicense: readFileSync(new URL('../LICENSE', import.meta.resolve('three')), 'utf8'),
})
