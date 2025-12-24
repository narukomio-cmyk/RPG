
export enum SkillType {
  NORMAL = 'NORMAL',
  ULTIMATE = 'ULTIMATE'
}

export enum SkillCategory {
  DAMAGE = 'DAMAGE',
  HEAL = 'HEAL',
  BUFF = 'BUFF'
}

export enum Element {
  PHYSICAL = 'PHYSICAL',
  FIRE = 'FIRE',
  ICE = 'ICE',
  THUNDER = 'THUNDER'
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  damageMult: number;
  type: SkillType;
  category: SkillCategory;
  element: Element;
  cooldown: number;
  currentCD: number;
  ignoreDef?: boolean;
  alwaysCrit?: boolean;
  healPercent?: number;
  buffStat?: 'atk' | 'def';
  buffMult?: number;
  isMeteor?: boolean;
}

export interface EnemySkill {
  name: string;
  description: string;
  damageMult: number;
  statusEffect?: string;
}

export interface PassiveSkill {
  id: string;
  name: string;
  description: string;
}

export interface Item {
  id: string;
  name: string;
  type: 'WEAPON' | 'ARMOR' | 'ACCESSORY';
  price: number;
  atkBonus: number;
  defBonus: number;
  hpBonus: number;
  description: string;
}

export interface CharacterStats {
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  level: number;
  gold: number;
}

export interface Player extends CharacterStats {
  name: string;
  class: string;
  passive: PassiveSkill;
  skills: Skill[];
  equipment: {
    weapon?: Item;
    armor?: Item;
    accessory?: Item;
  };
  battleBuffs: {
    atk: number;
    def: number;
  };
}

export interface Enemy {
  name: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  goldDrop: number;
  isBoss: boolean;
  image: string;
  element: Element;
  weakness: Element;
  skills: EnemySkill[];
}

export type GamePhase = 'CHAR_CREATION' | 'LOBBY' | 'BATTLE' | 'SHOP' | 'REST' | 'GAMEOVER' | 'VICTORY' | 'LEVELUP';

export interface GameState {
  day: number;
  player: Player;
  phase: GamePhase;
  logs: string[];
  currentEnemy?: Enemy;
}
