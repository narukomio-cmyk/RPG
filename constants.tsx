
import { Player, SkillType, SkillCategory, PassiveSkill, Item, Enemy, Element, Skill } from './types';

export const CLASSES = [
  { name: '戦士', desc: '攻撃力が高いパワータイプ', atk: 25, def: 10, spd: 12, hp: 160 },
  { name: '僧侶', desc: '防御力と生命力に優れたタイプ', atk: 15, def: 18, spd: 10, hp: 200 },
  { name: '盗賊', desc: '素早さが極めて高いスピードタイプ', atk: 20, def: 8, spd: 25, hp: 140 },
];

export const PASSIVES: PassiveSkill[] = [
  { id: 'BRAVE', name: '勇敢', description: 'クリティカルで与えるダメージが2倍（通常は1.5倍）になる' },
  { id: 'GENIUS', name: '天才', description: 'スキルが一定確率で連続発動する' },
  { id: 'AGILE', name: '俊敏', description: '50％の確率で敵の攻撃を回避する' },
];

export const NORMAL_SKILLS: Skill[] = [
  { id: 'fire', name: 'ファイア', description: '炎属性のダメージ (1.4倍)', damageMult: 1.4, type: SkillType.NORMAL, category: SkillCategory.DAMAGE, element: Element.FIRE, cooldown: 1, currentCD: 0 },
  { id: 'thunder', name: 'サンダー', description: '雷属性のダメージ (1.4倍)', damageMult: 1.4, type: SkillType.NORMAL, category: SkillCategory.DAMAGE, element: Element.THUNDER, cooldown: 1, currentCD: 0 },
  { id: 'freeze', name: 'フリーズ', description: '氷属性のダメージ (1.4倍)', damageMult: 1.4, type: SkillType.NORMAL, category: SkillCategory.DAMAGE, element: Element.ICE, cooldown: 1, currentCD: 0 },
  { id: 'vital', name: '急所突き', description: '必ずクリティカルダメージを与える (1.2倍)', damageMult: 1.2, type: SkillType.NORMAL, category: SkillCategory.DAMAGE, element: Element.PHYSICAL, cooldown: 1, currentCD: 0, alwaysCrit: true },
  { id: 'shield_break', name: '破壊の一撃', description: '敵の防御を無視してダメージを与える', damageMult: 1.0, type: SkillType.NORMAL, category: SkillCategory.DAMAGE, element: Element.PHYSICAL, cooldown: 1, currentCD: 0, ignoreDef: true },
  { id: 'heal', name: 'ヒール', description: '体力を最大HPの30％回復する', damageMult: 0, type: SkillType.NORMAL, category: SkillCategory.HEAL, element: Element.PHYSICAL, cooldown: 1, currentCD: 0, healPercent: 30 },
  { id: 'berserk', name: 'バーサク', description: '戦闘終了まで自分の攻撃力を2倍にする', damageMult: 0, type: SkillType.NORMAL, category: SkillCategory.BUFF, element: Element.PHYSICAL, cooldown: 3, currentCD: 0, buffStat: 'atk', buffMult: 2 },
  { id: 'iron', name: '鋼鉄の体', description: '戦闘終了まで自分の防御力を2倍にする', damageMult: 0, type: SkillType.NORMAL, category: SkillCategory.BUFF, element: Element.PHYSICAL, cooldown: 3, currentCD: 0, buffStat: 'def', buffMult: 2 },
];

export const ULTIMATES: Skill[] = [
  { id: 'isshen', name: '一閃', description: '防御無視の極大ダメージ (2.5倍)', damageMult: 2.5, type: SkillType.ULTIMATE, category: SkillCategory.DAMAGE, element: Element.PHYSICAL, cooldown: 5, currentCD: 0, ignoreDef: true },
  { id: 'angel', name: '天使の息吹', description: '自分の体力を全回復する', damageMult: 0, type: SkillType.ULTIMATE, category: SkillCategory.HEAL, element: Element.PHYSICAL, cooldown: 5, currentCD: 0, healPercent: 100 },
  { id: 'meteor', name: '隕石', description: '敵の弱点属性を突き大ダメージを与える (3.0倍)', damageMult: 3.0, type: SkillType.ULTIMATE, category: SkillCategory.DAMAGE, element: Element.PHYSICAL, cooldown: 5, currentCD: 0, isMeteor: true },
];

export const SHOP_ITEMS: Item[] = [
  { id: 'i1', name: 'ミスリルの剣', type: 'WEAPON', price: 100, atkBonus: 12, defBonus: 0, hpBonus: 0, description: '魔力を帯びた軽量な剣' },
  { id: 'i2', name: '竜の鱗鎧', type: 'ARMOR', price: 150, atkBonus: 0, defBonus: 15, hpBonus: 40, description: '火炎耐性を持つ堅牢な鎧' },
  { id: 'i3', name: '賢者の指輪', type: 'ACCESSORY', price: 80, atkBonus: 5, defBonus: 5, hpBonus: 20, description: '全能力を底上げする指輪' },
  { id: 'i4', name: '魔剣グラム', type: 'WEAPON', price: 350, atkBonus: 35, defBonus: 0, hpBonus: 0, description: '神をも屠る伝説の魔剣' },
  { id: 'i5', name: 'イージスの盾', type: 'ARMOR', price: 300, atkBonus: 0, defBonus: 25, hpBonus: 100, description: 'あらゆる攻撃を弾く神盾' },
];

export const ENEMY_TEMPLATES = [
  { name: 'フレイムスピリット', hp: 60, atk: 20, def: 8, spd: 18, gold: 50, img: 'https://picsum.photos/seed/fire/200/200', element: Element.FIRE, weakness: Element.ICE, skills: [{ name: '地獄の業火', description: '激しい炎で焼き尽くす', damageMult: 1.4 }] },
  { name: 'アイスゴーレム', hp: 120, atk: 12, def: 25, spd: 5, gold: 80, img: 'https://picsum.photos/seed/icegolem/200/200', element: Element.ICE, weakness: Element.THUNDER, skills: [{ name: '凍てつく波動', description: '周囲の熱を奪い去る', damageMult: 1.1 }] },
  { name: 'ライトニングバード', hp: 80, atk: 18, def: 12, spd: 35, gold: 60, img: 'https://picsum.photos/seed/storm/200/200', element: Element.THUNDER, weakness: Element.PHYSICAL, skills: [{ name: '電光石火', description: '目にも止まらぬ速さの突撃', damageMult: 1.2 }] },
  { name: 'ポイズンスライム', hp: 100, atk: 15, def: 5, spd: 12, gold: 40, img: 'https://picsum.photos/seed/poison/200/200', element: Element.PHYSICAL, weakness: Element.FIRE, skills: [{ name: '溶解液', description: '装備を溶かす粘液', damageMult: 1.05 }] },
  { name: 'シャドウナイト', hp: 180, atk: 25, def: 20, spd: 18, gold: 120, img: 'https://picsum.photos/seed/darkknight/200/200', element: Element.PHYSICAL, weakness: Element.THUNDER, skills: [{ name: '暗黒剣', description: '闇の力を纏った斬撃', damageMult: 1.6 }] },
];

export const FINAL_BOSS: Enemy = {
  name: '終焉を齎す者 アバドン',
  hp: 1500,
  maxHp: 1500,
  atk: 65,
  def: 50,
  spd: 35,
  goldDrop: 0,
  isBoss: true,
  image: 'https://picsum.photos/seed/final/400/400',
  element: Element.PHYSICAL,
  weakness: Element.FIRE,
  skills: [
    { name: 'カタストロフィ', description: '世界を滅ぼす一撃', damageMult: 2.2 },
    { name: 'ナイトメア', description: '悪夢を見せる', damageMult: 1.4 }
  ]
};
