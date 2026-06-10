/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sword, 
  Trophy, 
  RotateCcw, 
  Play, 
  Lock, 
  Volume2, 
  VolumeX, 
  HelpCircle, 
  Shield, 
  Flame, 
  Sparkles,
  Award
} from 'lucide-react';
import GameCanvas, { WEAPON_SKINS } from './components/GameCanvas';
import { soundManager } from './components/SoundManager';
import { WeaponSkin } from './types';

export default function App() {
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [frenzyGauge, setFrenzyGauge] = useState(0);
  const [isFrenzyActive, setIsFrenzyActive] = useState(false);
  
  const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover'>('start');
  const [activeSkin, setActiveSkin] = useState<WeaponSkin>(WEAPON_SKINS[0]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [lastComboNotice, setLastComboNotice] = useState<string | null>(null);

  // Restore High Score on Mount
  useEffect(() => {
    const saved = localStorage.getItem('slashing_barrage_highscore_jp');
    if (saved) {
      setHighScore(parseInt(saved, 10));
    }
  }, []);

  // Update High Score persistences
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('slashing_barrage_highscore_jp', score.toString());
    }
  }, [score, highScore]);

  // Handle game starter triggers
  const startGame = () => {
    setScore(0);
    setLives(3);
    setFrenzyGauge(0);
    setIsFrenzyActive(false);
    setGameState('playing');
    setLastComboNotice(null);
    soundManager.enabled = soundEnabled;
    soundManager.playStart();
  };

  // Toggle dynamic sound context
  const handleToggleSound = () => {
    const enabled = soundManager.toggleSound();
    setSoundEnabled(enabled);
  };

  // Callback wrapper when canvas registers awesome slashes combo
  const handleComboTriggered = (count: number) => {
    setLastComboNotice(`${count}連斬 (Combo x${count}!)`);
    // auto expire banner
    setTimeout(() => {
      setLastComboNotice((prev) => (prev?.includes(`${count}連斬`) ? null : prev));
    }, 2800);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between font-sans antialiased selection:bg-rose-500/30 selection:text-rose-200">
      
      {/* HEADER NAVIGATION BAR */}
      <header className="border-b border-slate-900 bg-slate-950/60 backdrop-blur-md px-4 py-3 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-rose-600/10 p-2 rounded-lg border border-rose-500/30 animate-pulse">
              <Sword className="h-6 w-6 text-rose-500" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold tracking-tight bg-gradient-to-r from-rose-500 via-amber-500 to-rose-400 bg-clip-text text-transparent">
                連撃・敵斬り無双
              </h1>
              <p className="text-[10px] text-slate-500 font-mono tracking-widest uppercase">
                Slicing Barrage Musou
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowTutorial(!showTutorial)}
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition"
              title="指南 (Tutorial)"
              id="tutorial-toggle"
            >
              <HelpCircle className="h-5 w-5" />
            </button>
            <button
              onClick={handleToggleSound}
              className={`p-2 rounded-lg border transition ${
                soundEnabled 
                  ? 'bg-rose-950/40 border-rose-500/30 text-rose-400 hover:bg-rose-950/60' 
                  : 'bg-slate-900 border-slate-800 text-slate-500 hover:bg-slate-800'
              }`}
              title={soundEnabled ? "消音 (Mute)" : "発音 (Unmute)"}
              id="sound-toggle"
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* GAME CONTENT BODY AREA */}
      <main className="flex-grow max-w-5xl w-full mx-auto p-3 md:p-6 flex flex-col justify-center space-y-4">
        
        {/* VIEWPORTS ROUTER STATE SWITCH BOARD */}
        {gameState === 'start' && (
          <div className="bg-slate-900/60 rounded-3xl border border-slate-800 p-6 md:p-10 text-center shadow-2xl relative overflow-hidden flex flex-col justify-center min-h-[50vh]" id="mode-start-screen">
            {/* Elegant Japanese Background Floating Symbol */}
            <div className="absolute inset-0 pointer-events-none opacity-5 flex items-center justify-center select-none">
              <span className="text-[15rem] font-bold">斬</span>
            </div>

            <div className="max-w-lg mx-auto space-y-6 relative z-10">
              <div className="inline-flex items-center space-x-1 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/25">
                <Sparkles className="h-3.5 w-3.5 text-amber-500 animate-spin" />
                <span className="text-[11px] text-amber-500 font-bold font-mono tracking-wider uppercase">Relentless Slashing Action</span>
              </div>

              <div className="space-y-2">
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-slate-50">
                  極・連撃 敵斬り無双
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  現れる敵忍や重装兵を、スワイプやドラッグで縦横無尽に斬りまくれ！
                  爆弾を避けて無双ゲージを溜め、伝説の【極・無双モード】を発動せよ。
                </p>
              </div>

              <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 flex items-center justify-around text-center">
                <div className="space-y-1">
                  <p className="text-[11px] text-slate-500 font-mono tracking-wider uppercase">個人最高得点</p>
                  <p className="text-2xl font-black text-amber-400 tracking-tight flex items-center justify-center space-x-1 font-mono">
                    <Trophy className="h-5 w-5 text-amber-500 shrink-0" />
                    <span>{highScore.toLocaleString()}</span>
                  </p>
                </div>
                <div className="h-8 w-px bg-slate-800" />
                <div className="space-y-1">
                  <p className="text-[11px] text-slate-500 font-mono tracking-wider uppercase">現在の得点</p>
                  <p className="text-2xl font-black text-rose-500 tracking-tight font-mono">--</p>
                </div>
              </div>

              <div>
                <button
                  onClick={startGame}
                  className="w-full sm:w-auto px-10 py-4 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 font-bold text-slate-50 shadow-lg shadow-rose-950/40 hover:shadow-rose-900/50 hover:scale-102 transition duration-200 flex items-center justify-center space-x-2 mx-auto"
                  id="btn-play-game"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>戦闘開始 (Start Slashing)</span>
                </button>
              </div>

              {/* Minimal Blade Selection Indicator */}
              <div className="text-xs text-slate-500">
                選択中の刀: <span className="text-rose-400 font-bold">{activeSkin.kanji} ({activeSkin.name})</span>
              </div>
            </div>
          </div>
        )}

        {gameState === 'playing' && (
          <div className="space-y-4" id="mode-playing-screen">
            {/* LIVE STATUS DASHBOARD SCORER AND METERS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              
              {/* Score Indicator Column */}
              <div className="bg-slate-900/40 border border-slate-900 p-3 rounded-xl flex items-center space-x-3.5">
                <div className="bg-emerald-500/10 p-2.5 rounded-lg border border-emerald-500/20">
                  <Trophy className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">討伐点 (Score)</p>
                  <p className="text-2xl font-black text-slate-50 font-mono tracking-tight">{score.toLocaleString()}</p>
                </div>
              </div>

              {/* Dynamic Frenzy Musou Indicator Column */}
              <div className="bg-slate-900/40 border border-slate-900 p-3 rounded-xl flex flex-col justify-center">
                <div className="flex justify-between items-center mb-1 text-[10px] font-mono tracking-wider">
                  <span className="text-amber-500 flex items-center space-x-1">
                    <Flame className="h-3.5 w-3.5 animate-pulse text-amber-500" />
                    <span className="font-bold">極・無双ゲージ (Frenzy Gauge)</span>
                  </span>
                  <span className="text-slate-400">{frenzyGauge.toFixed(0)}%</span>
                </div>
                <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-800 relative">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      isFrenzyActive 
                        ? 'bg-gradient-to-r from-red-500 via-amber-500 to-red-600 animate-pulse' 
                        : 'bg-gradient-to-r from-amber-600 to-rose-600'
                    }`}
                    style={{ width: `${frenzyGauge}%` }}
                  />
                  {frenzyGauge >= 100 && (
                    <div className="absolute inset-0 bg-amber-500/30 animate-ping rounded-full pointer-events-none" />
                  )}
                </div>
              </div>

              {/* Character Lives Hearts Column */}
              <div className="bg-slate-900/40 border border-slate-900 p-3 rounded-xl flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20">
                    <Shield className="h-5 w-5 text-rose-500" />
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">残機 (Hearts)</p>
                    <div className="flex space-x-1.5 mt-0.5" id="lives-container">
                      {[1, 2, 3].map((val) => (
                        <span 
                          key={val} 
                          className={`text-lg transition-transform duration-300 select-none ${
                            val <= lives ? 'text-rose-500 scale-100' : 'text-slate-800 scale-75 line-through opacity-25'
                          }`}
                        >
                          ❤️
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Show recent high combo warning */}
                {lastComboNotice && (
                  <div className="text-xs font-bold text-amber-400 bg-amber-500/15 py-1 px-2.5 rounded-md border border-amber-500/30 animate-bounce">
                    {lastComboNotice}
                  </div>
                )}
              </div>

            </div>

            {/* INTERACTIVE CANVAS ENERGISED WINDOW */}
            <GameCanvas 
              score={score}
              setScore={setScore}
              highScore={highScore}
              setHighScore={setHighScore}
              lives={lives}
              setLives={setLives}
              frenzyGauge={frenzyGauge}
              setFrenzyGauge={setFrenzyGauge}
              activeSkin={activeSkin}
              isFrenzyActive={isFrenzyActive}
              setIsFrenzyActive={setIsFrenzyActive}
              gameState={gameState}
              setGameState={setGameState}
              onComboTriggered={handleComboTriggered}
            />

            <div className="text-center">
              <p className="text-xs text-slate-500 select-none">
                【操作指南】画面上をマウスのドラッグやスマホのスワイプで素早くなぞることで、その軌跡で敵を斬り倒せます。
              </p>
            </div>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="bg-slate-900/60 rounded-3xl border border-rose-950 p-6 md:p-10 text-center shadow-2xl relative overflow-hidden flex flex-col justify-center min-h-[50vh]" id="mode-gameover-screen">
            {/* Visual Red Flash Underlay */}
            <div className="absolute inset-x-0 top-0 h-1.5 bg-rose-600" />
            
            <div className="max-w-lg mx-auto space-y-6">
              <div className="inline-flex items-center space-x-1 bg-red-500/10 px-3 py-1 bg-rose-500/10 rounded-full border border-rose-500/25">
                <Award className="h-3.5 w-3.5 text-rose-500" />
                <span className="text-[11px] text-rose-500 font-bold font-mono tracking-wider uppercase">戦果報告 (Combat Complete)</span>
              </div>

              <div className="space-y-2">
                <h2 className="text-3xl md:text-5xl font-black tracking-tighter text-rose-500">
                  合戦終了 - 討死
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  戦いの幕が下りた。あなたの伝説的連撃の成果は以下の通りである。
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-slate-950/60 p-5 rounded-2xl border border-slate-900">
                <div className="text-center space-y-1">
                  <p className="text-xs text-slate-500">今回の討伐点 (Your Score)</p>
                  <p className="text-3xl font-black text-rose-400 font-mono tracking-tight">
                    {score.toLocaleString()}
                  </p>
                </div>
                <div className="text-center space-y-1 border-l border-slate-800">
                  <p className="text-xs text-slate-500">最高討伐点 (High Score)</p>
                  <p className="text-3xl font-black text-amber-400 font-mono tracking-tight flex items-center justify-center space-x-1">
                    <span>{highScore.toLocaleString()}</span>
                  </p>
                </div>
              </div>

              {/* Special motivational lines depending on achievements */}
              <div className="text-xs text-slate-400 font-mono py-1">
                {score >= 3000 ? (
                  <span className="text-amber-400 font-bold">👑 「天下無双」の斬撃使い！ 乱世をその腕で制圧した。</span>
                ) : score >= 1200 ? (
                  <span className="text-rose-400 font-bold">✨ 「一騎当千」の達人！ 敵軍に恐怖を植え付けた。</span>
                ) : score >= 500 ? (
                  <span className="text-indigo-400 font-bold">🗡️ 「俊英下忍」の素質あり！ さらなる修行に励め。</span>
                ) : (
                  <span>⚔️ まだまだ修行が足りぬ！ 気合を入れて再挑戦せよ。</span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={startGame}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-950 font-bold shadow-md hover:scale-102 transition flex items-center justify-center space-x-2"
                  id="btn-restart-game"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>再度出撃 (Try Again)</span>
                </button>
                <button
                  onClick={() => setGameState('start')}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 font-bold transition"
                  id="btn-title-return"
                >
                  タイトルへ戻る
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. MILITARY ARSENAL SHOP (武具刀匠 - 高得点解放) AREA */}
        <section className="bg-slate-900/40 border border-slate-900 rounded-3xl p-5 md:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sword className="h-5 w-5 text-amber-500" />
              <h3 className="font-bold text-base md:text-lg">武具刀鍛冶 (Katana Arsenal)</h3>
            </div>
            <span className="text-[10px] text-slate-500 font-mono">Unlock milestones based on High Score</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" id="weapon-arsenal-grid border">
            {WEAPON_SKINS.map((skin) => {
              const isLocked = highScore < skin.price;
              const isActive = activeSkin.id === skin.id;

              return (
                <div
                  key={skin.id}
                  onClick={() => !isLocked && setActiveSkin(skin)}
                  className={`group relative p-3.5 rounded-xl border-2 transition-all duration-300 flex flex-col justify-between ${
                    isLocked 
                      ? 'bg-slate-950/20 border-slate-900/60 opacity-60 cursor-not-allowed' 
                      : isActive
                        ? 'bg-slate-900 border-rose-500 scale-102 shadow-lg shadow-rose-950/10 cursor-pointer'
                        : 'bg-slate-900/60 border-slate-850 hover:border-slate-700 cursor-pointer'
                  }`}
                  id={`skin-card-${skin.id}`}
                >
                  {/* Lock Overlay */}
                  {isLocked && (
                    <div className="absolute top-2.5 right-2.5 text-slate-700 group-hover:text-amber-500 transition-colors">
                      <Lock className="h-4 w-4" />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold tracking-wider px-2 py-0.5 rounded-md bg-slate-950 text-slate-400">
                        {skin.kanji}
                      </span>
                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm tracking-tight text-slate-100 group-hover:text-white">
                        {skin.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-normal line-clamp-2">
                        {skin.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-slate-950 flex justify-between items-center text-[10px] font-mono">
                    {isLocked ? (
                      <span className="text-amber-500 font-bold">解放: {skin.price.toLocaleString()}点</span>
                    ) : (
                      <span className="text-emerald-500 font-bold flex items-center space-x-0.5">
                        <Sparkles className="h-3 w-3" />
                        <span>解放済み</span>
                      </span>
                    )}

                    {/* Stats display */}
                    <span className="text-slate-500">
                      威力: x{skin.damageMultiplier.toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* GUIDES AND INSTRUCTIONS CARD Drawer Toggle */}
        {(showTutorial || lastComboNotice) && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-5 space-y-3" id="tutorial-card">
            <h4 className="font-bold text-sm text-amber-500 flex items-center space-x-1">
              <HelpCircle className="h-4 w-4" />
              <span>対合戦指南書 (Military General Directives)</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-400 leading-relaxed">
              <ul className="space-y-2 list-disc list-inside">
                <li>
                  <strong className="text-slate-100">忍兵「🥷 下忍」:</strong> 
                  もっとも一般的な敵。一刀のもとに斬り伏せることが可能。極・無双モードの発動糧となる。
                </li>
                <li>
                  <strong className="text-slate-100">重装盾兵「🛡️ 甲冑武者」:</strong> 
                  頑丈な盾。2回の斬撃が必要(雷神剣や天照なら一振りの威力が高く効果的)。
                </li>
                <li>
                  <strong className="text-slate-100">俊足「🦊 天狗影」:</strong> 
                  風のように素早い忍者。捉えるのが難しいが、仕留めれば高い得点が手に入る。
                </li>
              </ul>
              <ul className="space-y-2 list-disc list-inside">
                <li>
                  <strong className="text-rose-500">禁忌「💣 爆発玉」:</strong> 
                  絶対に斬ってはいけない。爆発すると画面が揺れ、残機が1つ減少する。
                </li>
                <li>
                  <strong className="text-yellow-400">招福「🐱 福招ねこ」:</strong> 
                  稀に出現する幸運の猫。斬ると大量の得点と極・無双ゲージを大幅に獲得できる。
                </li>
                <li>
                  <strong className="text-purple-400">大魔王「👹 羅刹」:</strong> 
                  1,800点ごとに現れるボス。動き回りながら下忍や爆弾を投げる。12回斬って仕留めよ！
                </li>
              </ul>
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-950 py-4 bg-slate-950 text-center text-slate-600 text-[10px] font-mono tracking-wider">
        <p>© 2026 連撃・敵斬り無双 / Slicing Barrage Master. Built with Pride.</p>
      </footer>
    </div>
  );
}
