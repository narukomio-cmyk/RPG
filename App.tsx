
import React, { useState, useEffect, useMemo } from 'react';
import { GameState, Player, Enemy, Item, Skill, SkillType, SkillCategory, Element, EnemySkill, PassiveSkill } from './types';
import { CLASSES, PASSIVES, NORMAL_SKILLS, ULTIMATES, ENEMY_TEMPLATES, FINAL_BOSS, SHOP_ITEMS } from './constants';
import { getBattleFlavorText, getEnemyIntro } from './services/geminiService';

const StatBadge = ({ icon, label, value, color }: { icon: string, label: string, value: number | string, color: string }) => (
  <div className={`flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 ${color}`}>
    <i className={`fas ${icon}`}></i>
    <span className="text-xs uppercase font-bold opacity-70">{label}</span>
    <span className="text-sm font-bold ml-auto">{value}</span>
  </div>
);

const ElementIcon = ({ element }: { element: Element }) => {
  const configs = {
    [Element.FIRE]: { icon: 'fa-fire', color: 'text-orange-500' },
    [Element.ICE]: { icon: 'fa-snowflake', color: 'text-blue-400' },
    [Element.THUNDER]: { icon: 'fa-bolt', color: 'text-yellow-400' },
    [Element.PHYSICAL]: { icon: 'fa-hand-fist', color: 'text-slate-400' },
  };
  return <i className={`fas ${configs[element].icon} ${configs[element].color}`} title={element}></i>;
};

const App: React.FC = () => {
  // --- STATE ---
  const [creationStep, setCreationStep] = useState(0);
  const [creationData, setCreationData] = useState<{
    classIdx: number;
    passiveIdx: number;
    skillIds: string[];
    ultId: string;
  }>({ classIdx: -1, passiveIdx: -1, skillIds: [], ultId: '' });

  const [game, setGame] = useState<GameState>({
    day: 1,
    player: {} as Player, // Initialized after creation
    phase: 'CHAR_CREATION',
    logs: ['新たな伝説が今、幕を開ける。'],
  });

  const [battleState, setBattleState] = useState<{
    turn: 'PLAYER' | 'ENEMY';
    isProcessing: boolean;
    flashEffect: boolean;
  }>({ turn: 'PLAYER', isProcessing: false, flashEffect: false });

  // --- HELPERS ---
  const addLog = (msg: string) => {
    setGame(prev => ({ ...prev, logs: [msg, ...prev.logs].slice(0, 5) }));
  };

  const calculateTotalAtk = (p: Player) => (p.atk + (p.equipment.weapon?.atkBonus || 0)) * p.battleBuffs.atk;
  const calculateTotalDef = (p: Player) => (p.def + (p.equipment.armor?.defBonus || 0) + (p.equipment.accessory?.defBonus || 0)) * p.battleBuffs.def;
  const calculateTotalMaxHp = (p: Player) => p.maxHp + (p.equipment.armor?.hpBonus || 0) + (p.equipment.accessory?.hpBonus || 0);

  // --- CHARACTER CREATION ---
  const finalizeCreation = () => {
    const cls = CLASSES[creationData.classIdx];
    const pas = PASSIVES[creationData.passiveIdx];
    const skills = NORMAL_SKILLS.filter(s => creationData.skillIds.includes(s.id));
    const ult = ULTIMATES.find(u => u.id === creationData.ultId)!;

    const initialPlayer: Player = {
      name: '英雄',
      class: cls.name,
      hp: cls.hp,
      maxHp: cls.hp,
      atk: cls.atk,
      def: cls.def,
      spd: cls.spd,
      level: 1,
      gold: 150,
      passive: pas,
      skills: [...skills, ult],
      equipment: {},
      battleBuffs: { atk: 1, def: 1 }
    };

    setGame(prev => ({ ...prev, player: initialPlayer, phase: 'LOBBY' }));
    addLog(`${cls.name}として旅を始めた。`);
  };

  // --- ACTIONS ---
  const startBattle = async () => {
    const template = ENEMY_TEMPLATES[Math.floor(Math.random() * ENEMY_TEMPLATES.length)];
    const scaling = 1 + (game.day - 1) * 0.12;
    const enemy: Enemy = {
      name: template.name,
      hp: Math.floor(template.hp * scaling),
      maxHp: Math.floor(template.hp * scaling),
      atk: Math.floor(template.atk * scaling),
      def: Math.floor(template.def * scaling),
      spd: Math.floor(template.spd * scaling),
      goldDrop: Math.floor(template.gold * scaling),
      isBoss: false,
      // Fix: Line 97 - Use template.img as defined in ENEMY_TEMPLATES in constants.tsx
      image: template.img,
      element: template.element,
      weakness: template.weakness,
      skills: template.skills
    };

    const intro = await getEnemyIntro(enemy.name, false);
    addLog(intro);
    setGame(prev => ({ 
      ...prev, 
      currentEnemy: enemy, 
      phase: 'BATTLE',
      player: { ...prev.player, battleBuffs: { atk: 1, def: 1 } } // Reset buffs
    }));
    setBattleState({ turn: game.player.spd >= enemy.spd ? 'PLAYER' : 'ENEMY', isProcessing: false, flashEffect: false });
  };

  const handleEscape = () => {
    if (Math.random() < 0.7) {
      addLog("なんとか逃走に成功した。");
      setGame(prev => ({ ...prev, phase: 'LOBBY', currentEnemy: undefined }));
    } else {
      addLog("逃げ道が塞がれている！");
      setBattleState(prev => ({ ...prev, turn: 'ENEMY' }));
    }
  };

  const handleRest = () => {
    setGame(prev => ({
      ...prev,
      player: { ...prev.player, hp: Math.min(calculateTotalMaxHp(prev.player), prev.player.hp + 100) },
      phase: 'LOBBY',
      day: prev.day + 1
    }));
    addLog(`休息をとり、大幅に体力が回復した。`);
    if (game.day + 1 >= 10) {
      setGame(prev => ({ ...prev, currentEnemy: FINAL_BOSS, phase: 'BATTLE', player: { ...prev.player, battleBuffs: { atk: 1, def: 1 } } }));
      addLog("最後の10日目。魔王との決戦が始まる...");
    }
  };

  // --- BATTLE LOGIC ---
  const processTurn = async (skill?: Skill) => {
    if (!game.currentEnemy || battleState.isProcessing) return;

    setBattleState(prev => ({ ...prev, isProcessing: true }));

    if (battleState.turn === 'PLAYER') {
      const p = game.player;
      const e = game.currentEnemy;
      const isGenius = p.passive.id === 'GENIUS' && skill && Math.random() < 0.3;
      const iterations = isGenius ? 2 : 1;

      for (let i = 0; i < iterations; i++) {
        if (isGenius && i === 1) addLog("天才の閃き！スキルが連続発動！");

        if (skill?.category === SkillCategory.HEAL) {
          const amount = Math.floor(calculateTotalMaxHp(p) * (skill.healPercent! / 100));
          setGame(prev => ({ ...prev, player: { ...prev.player, hp: Math.min(calculateTotalMaxHp(prev.player), prev.player.hp + amount) } }));
          addLog(`${skill.name}で体力を${amount}回復した。`);
        } else if (skill?.category === SkillCategory.BUFF) {
          setGame(prev => {
            const nextBuffs = { ...prev.player.battleBuffs };
            if (skill.buffStat === 'atk') nextBuffs.atk = skill.buffMult!;
            if (skill.buffStat === 'def') nextBuffs.def = skill.buffMult!;
            return { ...prev, player: { ...prev.player, battleBuffs: nextBuffs } };
          });
          addLog(`${skill.name}を発動。${skill.buffStat === 'atk' ? '攻撃力' : '防御力'}が上昇した！`);
        } else {
          // Damage logic
          const pAtk = calculateTotalAtk(p);
          let mult = skill ? skill.damageMult : 1.0;
          let isWeakness = false;
          let isCrit = skill?.alwaysCrit || Math.random() < 0.1;

          if (skill && (skill.element === e.weakness || (skill.isMeteor && e.weakness !== Element.PHYSICAL))) {
            mult *= (skill.isMeteor ? 3.0 : 1.5);
            isWeakness = true;
          }

          let damage = Math.floor(pAtk * mult);
          if (isCrit) {
            damage = Math.floor(damage * (p.passive.id === 'BRAVE' ? 2.0 : 1.5));
          }

          if (!skill?.ignoreDef) {
            damage = Math.max(1, damage - e.def);
          }

          setBattleState(prev => ({ ...prev, flashEffect: true }));
          setTimeout(() => setBattleState(prev => ({ ...prev, flashEffect: false })), 200);

          setGame(prev => ({
            ...prev,
            currentEnemy: prev.currentEnemy ? { ...prev.currentEnemy, hp: Math.max(0, prev.currentEnemy.hp - damage) } : undefined
          }));

          if (isWeakness) addLog("弱点！効果は抜群だ。");
          if (isCrit) addLog("クリティカルヒット！");
          const flavor = await getBattleFlavorText(p.name, e.name, skill?.name || "通常攻撃", damage, false);
          addLog(flavor);
        }

        // Wait a bit between repeated skills
        if (iterations > 1 && i === 0) await new Promise(r => setTimeout(r, 600));
      }

      // Update Cooldowns and Check Victory
      setGame(prev => {
        const nextSkills = prev.player.skills.map(s => {
          if (skill && s.id === skill.id) return { ...s, currentCD: s.cooldown + 1 };
          return s;
        });
        return { ...prev, player: { ...prev.player, skills: nextSkills } };
      });

      if (game.currentEnemy.hp - (iterations * 10 /* rough est for logic check, actual damage handled in setGame */) <= 0 || (game.currentEnemy.hp <= 0)) {
        // Victory Handled by Effect/Check
      } else {
        setBattleState(prev => ({ ...prev, turn: 'ENEMY', isProcessing: false }));
      }
    } else {
      // Enemy Turn
      const p = game.player;
      const e = game.currentEnemy!;
      const isAgileDodge = p.passive.id === 'AGILE' && Math.random() < 0.5;

      if (isAgileDodge) {
        addLog("俊敏！敵の攻撃を華麗に回避した。");
      } else {
        const useSkill = Math.random() < 0.4 && e.skills.length > 0;
        const eSkill = useSkill ? e.skills[Math.floor(Math.random() * e.skills.length)] : undefined;
        const eAtk = e.atk;
        const pDef = calculateTotalDef(p);
        const damage = Math.max(1, Math.floor((eAtk * (eSkill?.damageMult || 1)) - pDef));

        setGame(prev => ({ ...prev, player: { ...prev.player, hp: Math.max(0, prev.player.hp - damage) } }));
        const flavor = await getBattleFlavorText(p.name, e.name, eSkill?.name || "通常攻撃", damage, true);
        addLog(flavor);
      }

      // End of round: Passive recovery and cooldowns
      const recovery = Math.floor(calculateTotalMaxHp(p) * 0.05);
      setGame(prev => ({
        ...prev,
        player: { 
          ...prev.player, 
          hp: Math.min(calculateTotalMaxHp(prev.player), prev.player.hp + recovery),
          skills: prev.player.skills.map(s => ({ ...s, currentCD: Math.max(0, s.currentCD - 1) }))
        }
      }));
      if (recovery > 0) addLog(`${p.passive.name}: 体力が${recovery}再生した。`);

      if (game.player.hp <= 0) {
        setGame(prev => ({ ...prev, phase: 'GAMEOVER' }));
      } else {
        setBattleState(prev => ({ ...prev, turn: 'PLAYER', isProcessing: false }));
      }
    }
  };

  // Check victory after state updates
  useEffect(() => {
    if (game.phase === 'BATTLE' && game.currentEnemy && game.currentEnemy.hp <= 0 && !battleState.isProcessing) {
      const earnedGold = game.currentEnemy.goldDrop;
      addLog(`${game.currentEnemy.name}を討伐した！ (+${earnedGold} G)`);
      setTimeout(() => {
        if (game.currentEnemy?.isBoss) {
          setGame(prev => ({ ...prev, phase: 'VICTORY' }));
        } else {
          setGame(prev => ({
            ...prev,
            player: { ...prev.player, gold: prev.player.gold + earnedGold },
            phase: 'LEVELUP',
            day: prev.day + 1
          }));
        }
      }, 1000);
    }
  }, [game.currentEnemy?.hp, game.phase, battleState.isProcessing]);

  // --- RENDER CHARACTER CREATION ---
  if (game.phase === 'CHAR_CREATION') {
    return (
      <div className="min-h-screen p-8 flex flex-col items-center bg-slate-950 text-slate-100">
        <h1 className="text-4xl font-bold text-amber-500 mb-8 tracking-widest uppercase">Character Creation</h1>
        
        <div className="w-full max-w-3xl bg-slate-900/50 border border-slate-800 p-8 rounded-3xl backdrop-blur-md">
          {creationStep === 0 && (
            <div>
              <h2 className="text-2xl mb-6 flex items-center gap-3">
                <span className="bg-amber-500 text-slate-950 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">1</span>
                職業を選択してください
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {CLASSES.map((cls, idx) => (
                  <button 
                    key={cls.name}
                    onClick={() => setCreationData({ ...creationData, classIdx: idx })}
                    className={`p-6 rounded-2xl border-2 transition-all text-left ${creationData.classIdx === idx ? 'border-amber-500 bg-amber-500/10' : 'border-slate-800 bg-slate-800/50 hover:border-slate-600'}`}
                  >
                    <p className="text-lg font-bold">{cls.name}</p>
                    <p className="text-xs text-slate-400 mt-2">{cls.desc}</p>
                    <div className="mt-4 text-[10px] space-y-1 font-bold uppercase text-slate-500">
                      <p>ATK: {cls.atk} / DEF: {cls.def}</p>
                      <p>SPD: {cls.spd} / HP: {cls.hp}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {creationStep === 1 && (
            <div>
              <h2 className="text-2xl mb-6 flex items-center gap-3">
                <span className="bg-amber-500 text-slate-950 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">2</span>
                パッシブスキルを選択してください
              </h2>
              <div className="grid grid-cols-1 gap-4">
                {PASSIVES.map((pas, idx) => (
                  <button 
                    key={pas.id}
                    onClick={() => setCreationData({ ...creationData, passiveIdx: idx })}
                    className={`p-5 rounded-2xl border-2 transition-all text-left ${creationData.passiveIdx === idx ? 'border-amber-500 bg-amber-500/10' : 'border-slate-800 bg-slate-800/50 hover:border-slate-600'}`}
                  >
                    <p className="font-bold text-lg">{pas.name}</p>
                    <p className="text-sm text-slate-400">{pas.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {creationStep === 2 && (
            <div>
              <h2 className="text-2xl mb-6 flex items-center gap-3">
                <span className="bg-amber-500 text-slate-950 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">3</span>
                通常スキルを3つ選択してください ({creationData.skillIds.length} / 3)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {NORMAL_SKILLS.map((skill) => {
                  const isSelected = creationData.skillIds.includes(skill.id);
                  return (
                    <button 
                      key={skill.id}
                      onClick={() => {
                        if (isSelected) setCreationData({ ...creationData, skillIds: creationData.skillIds.filter(id => id !== skill.id) });
                        else if (creationData.skillIds.length < 3) setCreationData({ ...creationData, skillIds: [...creationData.skillIds, skill.id] });
                      }}
                      className={`p-4 rounded-xl border-2 transition-all text-left ${isSelected ? 'border-amber-500 bg-amber-500/10' : 'border-slate-800 bg-slate-800/50 hover:border-slate-600'}`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold">{skill.name}</span>
                        <ElementIcon element={skill.element} />
                      </div>
                      <p className="text-xs text-slate-400">{skill.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {creationStep === 3 && (
            <div>
              <h2 className="text-2xl mb-6 flex items-center gap-3">
                <span className="bg-amber-500 text-slate-950 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">4</span>
                必殺技を選択してください
              </h2>
              <div className="grid grid-cols-1 gap-4">
                {ULTIMATES.map((ult) => (
                  <button 
                    key={ult.id}
                    onClick={() => setCreationData({ ...creationData, ultId: ult.id })}
                    className={`p-5 rounded-2xl border-2 transition-all text-left ${creationData.ultId === ult.id ? 'border-purple-500 bg-purple-500/10' : 'border-slate-800 bg-slate-800/50 hover:border-slate-600'}`}
                  >
                    <p className="font-bold text-lg text-purple-400">{ult.name}</p>
                    <p className="text-sm text-slate-400">{ult.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-12 flex justify-between">
            <button 
              disabled={creationStep === 0}
              onClick={() => setCreationStep(creationStep - 1)}
              className="px-8 py-3 rounded-full bg-slate-800 hover:bg-slate-700 font-bold disabled:opacity-0"
            >
              戻る
            </button>
            <button 
              disabled={
                (creationStep === 0 && creationData.classIdx === -1) ||
                (creationStep === 1 && creationData.passiveIdx === -1) ||
                (creationStep === 2 && creationData.skillIds.length < 3) ||
                (creationStep === 3 && creationData.ultId === '')
              }
              onClick={() => {
                if (creationStep < 3) setCreationStep(creationStep + 1);
                else finalizeCreation();
              }}
              className="px-12 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold disabled:opacity-30 transition-all shadow-lg shadow-amber-500/20"
            >
              {creationStep === 3 ? '冒険を開始する' : '次へ'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER MAIN GAME ---
  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center justify-start bg-slate-950 text-slate-100">
      {/* Header Info */}
      <div className="w-full max-w-4xl flex flex-col md:flex-row justify-between items-center mb-6 gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-widest text-amber-500 uppercase">Day {game.day} / 10</h1>
          <p className="text-slate-500 font-bold uppercase tracking-tighter text-sm">{game.player.class} / {game.player.passive.name}</p>
        </div>
        <div className="flex gap-3 flex-wrap justify-center">
          <StatBadge icon="fa-heart" label="HP" value={`${game.player.hp} / ${calculateTotalMaxHp(game.player)}`} color="text-rose-400" />
          <StatBadge icon="fa-coins" label="GOLD" value={game.player.gold} color="text-amber-400" />
          <StatBadge icon="fa-star" label="LV" value={game.player.level} color="text-purple-400" />
        </div>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {game.phase === 'LOBBY' && (
            <div className="bg-slate-900/50 p-8 rounded-3xl border border-slate-800 backdrop-blur-md">
              <h2 className="text-2xl mb-8 fantasy-font text-slate-300">本日の行動</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button onClick={startBattle} className="bg-rose-600 hover:bg-rose-500 p-6 rounded-2xl transition-all border-b-4 border-rose-800 active:border-b-0 active:translate-y-1">
                  <i className="fas fa-sword text-3xl mb-2"></i>
                  <p className="font-bold">探索・戦闘</p>
                </button>
                <button onClick={() => setGame(prev => ({ ...prev, phase: 'SHOP' }))} className="bg-amber-600 hover:bg-amber-500 p-6 rounded-2xl transition-all border-b-4 border-amber-800 active:border-b-0 active:translate-y-1">
                  <i className="fas fa-shopping-cart text-3xl mb-2"></i>
                  <p className="font-bold">道具屋</p>
                </button>
                <button onClick={handleRest} className="bg-emerald-600 hover:bg-emerald-500 p-6 rounded-2xl transition-all border-b-4 border-emerald-800 active:border-b-0 active:translate-y-1">
                  <i className="fas fa-bed text-3xl mb-2"></i>
                  <p className="font-bold">休息 (回復)</p>
                </button>
              </div>
            </div>
          )}

          {game.phase === 'BATTLE' && game.currentEnemy && (
            <div className={`bg-slate-900 border-2 rounded-3xl overflow-hidden transition-all duration-300 ${battleState.flashEffect ? 'border-rose-400 scale-[1.01]' : 'border-rose-900/50'}`}>
              <div className="relative h-64 bg-slate-800 flex items-center justify-center">
                <img src={game.currentEnemy.image} className="h-full w-full object-cover opacity-50" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                <div className="absolute bottom-4 left-6 right-6">
                  <div className="flex justify-between items-end">
                    <div>
                      <div className="flex gap-2 mb-1">
                        <ElementIcon element={game.currentEnemy.element} />
                        <span className="text-[10px] text-slate-500 uppercase font-bold">Weakness</span>
                        <ElementIcon element={game.currentEnemy.weakness} />
                      </div>
                      <h3 className="text-3xl font-bold">{game.currentEnemy.name}</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{game.currentEnemy.atk} ATK</p>
                    </div>
                  </div>
                  <div className="mt-3 w-full bg-slate-800 h-2 rounded-full overflow-hidden border border-slate-700">
                    <div className="bg-rose-500 h-full transition-all duration-500" style={{ width: `${(game.currentEnemy.hp / game.currentEnemy.maxHp) * 100}%` }} />
                  </div>
                  <p className="text-right text-xs mt-1 text-slate-500">HP {game.currentEnemy.hp} / {game.currentEnemy.maxHp}</p>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <button 
                    disabled={battleState.turn !== 'PLAYER' || battleState.isProcessing}
                    onClick={() => processTurn()}
                    className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 p-3 rounded-xl border border-slate-600"
                  >
                    <p className="font-bold">通常攻撃</p>
                  </button>
                  {game.player.skills.map((skill) => (
                    <button 
                      key={skill.id}
                      disabled={battleState.turn !== 'PLAYER' || battleState.isProcessing || skill.currentCD > 0}
                      onClick={() => processTurn(skill)}
                      className={`${skill.type === SkillType.ULTIMATE ? 'bg-purple-700 hover:bg-purple-600 border-purple-500' : 'bg-slate-800 hover:bg-slate-700 border-slate-600'} disabled:opacity-30 p-3 rounded-xl border relative text-left`}
                    >
                      <div className="absolute top-1 right-2"><ElementIcon element={skill.element} /></div>
                      <p className="text-[10px] font-bold opacity-50">{skill.type}</p>
                      <p className="font-bold text-xs truncate">{skill.name}</p>
                      <p className={`text-[10px] font-bold ${skill.currentCD > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {skill.currentCD > 0 ? `CD: ${skill.currentCD}` : 'READY'}
                      </p>
                    </button>
                  ))}
                  <button 
                    disabled={battleState.turn !== 'PLAYER' || battleState.isProcessing || game.currentEnemy.isBoss}
                    onClick={handleEscape}
                    className="bg-slate-900 hover:bg-slate-800 p-3 rounded-xl border border-slate-700 text-slate-500"
                  >
                    <p className="font-bold">逃走</p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {game.phase === 'SHOP' && (
            <div className="bg-slate-900 p-8 rounded-3xl border border-slate-800">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-amber-500">道具屋</h2>
                <button onClick={() => setGame(prev => ({ ...prev, phase: 'LOBBY' }))} className="text-slate-500 hover:text-white"><i className="fas fa-times"></i></button>
              </div>
              <div className="space-y-4">
                {SHOP_ITEMS.map(item => (
                  <div key={item.id} className="bg-slate-800 p-4 rounded-2xl border border-slate-700 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex-1">
                      <h4 className="font-bold text-lg">{item.name}</h4>
                      <p className="text-sm text-slate-400">{item.description}</p>
                      <div className="flex gap-3 mt-2 text-[10px] font-bold uppercase">
                        {item.atkBonus > 0 && <span className="text-rose-400">ATK +{item.atkBonus}</span>}
                        {item.defBonus > 0 && <span className="text-cyan-400">DEF +{item.defBonus}</span>}
                        {item.hpBonus > 0 && <span className="text-emerald-400">HP +{item.hpBonus}</span>}
                      </div>
                    </div>
                    <button 
                      onClick={() => {
                        if (game.player.gold >= item.price) {
                          setGame(prev => {
                            const newPlayer = { ...prev.player, gold: prev.player.gold - item.price };
                            if (item.type === 'WEAPON') newPlayer.equipment.weapon = item;
                            if (item.type === 'ARMOR') newPlayer.equipment.armor = item;
                            if (item.type === 'ACCESSORY') newPlayer.equipment.accessory = item;
                            return { ...prev, player: newPlayer };
                          });
                          addLog(`${item.name}を装備した！`);
                        }
                      }}
                      className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-8 py-2 rounded-xl"
                    >
                      {item.price} G
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {game.phase === 'LEVELUP' && (
            <div className="bg-slate-900 p-10 rounded-3xl border-2 border-purple-500 text-center">
              <h2 className="text-4xl font-bold text-amber-500 mb-6">戦闘勝利！</h2>
              <p className="mb-8 text-slate-400">ステータスが向上した。</p>
              <button 
                onClick={() => setGame(prev => ({ 
                  ...prev, 
                  phase: 'LOBBY', 
                  player: { 
                    ...prev.player, 
                    level: prev.player.level + 1,
                    maxHp: prev.player.maxHp + 20,
                    hp: prev.player.maxHp + 20,
                    atk: prev.player.atk + 4,
                    def: prev.player.def + 3,
                    spd: prev.player.spd + 2
                  } 
                }))} 
                className="bg-purple-600 hover:bg-purple-500 px-12 py-3 rounded-full font-bold text-xl"
              >
                次へ進む
              </button>
            </div>
          )}

          {(game.phase === 'GAMEOVER' || game.phase === 'VICTORY') && (
            <div className={`p-16 rounded-3xl border-4 text-center ${game.phase === 'VICTORY' ? 'border-amber-500 bg-amber-500/10' : 'border-rose-900 bg-rose-950/40'}`}>
              <h2 className={`text-6xl font-bold mb-8 uppercase ${game.phase === 'VICTORY' ? 'text-amber-500' : 'text-rose-600'}`}>{game.phase}</h2>
              <p className="text-xl mb-12 text-slate-300">
                {game.phase === 'VICTORY' ? 'あなたは魔王を打ち倒し、世界に平和をもたらした！' : 'あなたの旅はここで終わった...'}
              </p>
              <button onClick={() => window.location.reload()} className="bg-white text-slate-900 font-bold px-12 py-4 rounded-full text-xl">リトライ</button>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-6">Status Details</h3>
            <div className="grid grid-cols-2 gap-3 mb-8">
              <div className="bg-slate-800/50 p-2 rounded-xl border border-slate-700">
                <p className="text-[10px] text-slate-500 font-bold uppercase">Attack</p>
                <p className="text-lg font-bold text-rose-400">{calculateTotalAtk(game.player)}</p>
              </div>
              <div className="bg-slate-800/50 p-2 rounded-xl border border-slate-700">
                <p className="text-[10px] text-slate-500 font-bold uppercase">Defense</p>
                <p className="text-lg font-bold text-cyan-400">{calculateTotalDef(game.player)}</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-4 p-3 bg-slate-800/50 rounded-2xl border border-slate-700">
                <i className="fas fa-sword text-rose-500 text-xl"></i>
                <div className="flex-1 overflow-hidden">
                  <p className="text-[10px] text-slate-500 uppercase">Weapon</p>
                  <p className="text-sm font-bold truncate">{game.player.equipment.weapon?.name || '素手'}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 p-3 bg-slate-800/50 rounded-2xl border border-slate-700">
                <i className="fas fa-shield text-cyan-500 text-xl"></i>
                <div className="flex-1 overflow-hidden">
                  <p className="text-[10px] text-slate-500 uppercase">Armor</p>
                  <p className="text-sm font-bold truncate">{game.player.equipment.armor?.name || '布の服'}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 p-6 rounded-3xl border border-slate-800 min-h-[300px] flex flex-col">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Adventure Log</h3>
            <div className="flex-1 space-y-4">
              {game.logs.map((log, i) => (
                <div key={i} className={`text-sm py-2 border-l-2 pl-4 ${i === 0 ? 'border-amber-500 text-slate-100 font-bold' : 'border-slate-800 text-slate-600'}`}>
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
