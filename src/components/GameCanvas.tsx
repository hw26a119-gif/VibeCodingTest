/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Enemy, Particle, ComboEffect, WeaponSkin, EnemyType, SlicedHalf } from '../types';
import { soundManager } from './SoundManager';

// Define the Arsenal Skins available in the game
export const WEAPON_SKINS: WeaponSkin[] = [
  {
    id: 'default',
    name: 'Blade of Crimson',
    kanji: '斬鉄丸',
    description: '標準的な刀。紅蓮の軌跡が空間を切り裂く。',
    price: 0,
    color: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.7)',
    particleType: 'spark',
    particleColor: '#fca5a5',
    slashWidth: 5,
    damageMultiplier: 1.0,
  },
  {
    id: 'lightning',
    name: 'Thunderbolt Edge',
    kanji: '雷神剣',
    description: '稲妻を宿す太刀。黄金の放電と星型火花が舞う。',
    price: 1500,
    color: '#eab308',
    glowColor: 'rgba(234, 179, 8, 0.8)',
    particleType: 'star',
    particleColor: '#fef08a',
    slashWidth: 7,
    damageMultiplier: 1.5,
  },
  {
    id: 'water',
    name: 'Murasame Torrent',
    kanji: '妖刀・村雨',
    description: '澄んだ水流を放つ名刀。水の飛沫と癒しの気泡が弾ける。',
    price: 3500,
    color: '#06b6d4',
    glowColor: 'rgba(6, 182, 212, 0.7)',
    particleType: 'bubble',
    particleColor: '#99f6e4',
    slashWidth: 6,
    damageMultiplier: 1.2,
  },
  {
    id: 'sakura',
    name: 'Sakura Blizzard',
    kanji: '桜吹雪',
    description: '風雅なる桜華を招く妖刀。斬撃跡から優美な桜の花びらが舞い散る。',
    price: 6500,
    color: '#ec4899',
    glowColor: 'rgba(236, 72, 153, 0.7)',
    particleType: 'petal',
    particleColor: '#fbcfe8',
    slashWidth: 6,
    damageMultiplier: 1.3,
  },
  {
    id: 'sunfire',
    name: 'Solar Flare Strike',
    kanji: '天照・獄炎',
    description: '太陽の業火をまとった神刀。爆発的な火の粉と紅煙を噴出する。',
    price: 12000,
    color: '#f97316',
    glowColor: 'rgba(249, 115, 22, 0.8)',
    particleType: 'smoke',
    particleColor: '#fed7aa',
    slashWidth: 8,
    damageMultiplier: 2.0,
  }
];

interface GameCanvasProps {
  score: number;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  highScore: number;
  setHighScore: React.Dispatch<React.SetStateAction<number>>;
  lives: number;
  setLives: React.Dispatch<React.SetStateAction<number>>;
  frenzyGauge: number;
  setFrenzyGauge: React.Dispatch<React.SetStateAction<number>>;
  activeSkin: WeaponSkin;
  isFrenzyActive: boolean;
  setIsFrenzyActive: (val: boolean) => void;
  gameState: 'start' | 'playing' | 'gameover';
  setGameState: (state: 'start' | 'playing' | 'gameover') => void;
  onComboTriggered: (count: number) => void;
}

export default function GameCanvas({
  score,
  setScore,
  highScore,
  setHighScore,
  lives,
  setLives,
  frenzyGauge,
  setFrenzyGauge,
  activeSkin,
  isFrenzyActive,
  setIsFrenzyActive,
  gameState,
  setGameState,
  onComboTriggered
}: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
  
  // Game values refs for high performance 60fps loop access
  const scoreRef = useRef(score);
  const livesRef = useRef(lives);
  const frenzyGaugeRef = useRef(frenzyGauge);
  const isFrenzyActiveRef = useRef(isFrenzyActive);
  const gameStateRef = useRef(gameState);
  
  // Update refs to synchronize with parent state
  useEffect(() => { scoreRef.current = score; }, [score]);
  useEffect(() => { livesRef.current = lives; }, [lives]);
  useEffect(() => { frenzyGaugeRef.current = frenzyGauge; }, [frenzyGauge]);
  useEffect(() => { isFrenzyActiveRef.current = isFrenzyActive; }, [isFrenzyActive]);
  useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

  // Entities stored inside refs to keep rendering loop smooth
  const enemiesRef = useRef<Enemy[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const combosRef = useRef<ComboEffect[]>([]);
  
  // Sword trail coordinates tracking
  const trailPointsRef = useRef<{ x: number, y: number, time: number }[]>([]);
  const lastPointRef = useRef<{ x: number, y: number } | null>(null);
  const isDrawingRef = useRef(false);

  // Combo system refs
  const swipeComboEnemiesRef = useRef<string[]>([]); // Sliced enemy IDs during a single continuous drag action
  const [activeComboCount, setActiveComboCount] = useState<number | null>(null);

  // Screen shake refs
  const shakeIntensityRef = useRef(0);
  const [isBossActive, setBossActive] = useState(false);
  const isBossActiveRef = useRef(false);
  
  // Timing / Spawners control
  const frameCountRef = useRef(0);
  const gravity = 0.09; // gravity per frame

  // Handle Canvas Resize Observation
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({ width, height });
        if (canvasRef.current) {
          canvasRef.current.width = width;
          canvasRef.current.height = height;
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Set initial Canvas dimension
  useEffect(() => {
    if (containerRef.current && canvasRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setDimensions({ width: rect.width, height: rect.height });
      canvasRef.current.width = rect.width;
      canvasRef.current.height = rect.height;
    }
  }, []);

  // Slicing Line Collision helper: Segment (x1, y1) to (x2, y2) with Circle center (cx, cy) and radius (r)
  const checkCircleIntersection = (
    x1: number, y1: number,
    x2: number, y2: number,
    cx: number, cy: number,
    r: number
  ): boolean => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
      const dx2 = cx - x1;
      const dy2 = cy - y1;
      return dx2 * dx2 + dy2 * dy2 <= r * r;
    }
    // Map vector math
    let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t)); // Bound to the segment length
    
    const closestX = x1 + t * dx;
    const closestY = y1 + t * dy;
    
    const distX = cx - closestX;
    const distY = cy - closestY;
    return distX * distX + distY * distY <= r * r * 1.3; // Give sliced boundaries a slightly wider hit envelope for great feeling
  };

  // Trigger high action screen shakes
  const triggerShake = (intensity: number) => {
    shakeIntensityRef.current = Math.max(shakeIntensityRef.current, intensity);
  };

  // Burst particle generators matching custom weapons
  const spawnSliceParticles = (enemy: Enemy, px: number, py: number) => {
    const isBoss = enemy.type === 'boss';
    const numParticles = isBoss ? 45 : enemy.type === 'golden_slime' ? 30 : 12;
    const coreColor = enemy.type === 'bomb' ? '#ff4500' : activeSkin.particleColor;
    const chosenType = enemy.type === 'bomb' ? 'smoke' : activeSkin.particleType;

    // Standard bursts
    for (let i = 0; i < numParticles; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 6;
      particlesRef.current.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 1.5,
        vy: Math.sin(angle) * speed - Math.random() * 2, // slightly drift up
        color: coreColor,
        size: 2 + Math.random() * 5,
        life: 1.0,
        maxLife: 0.35 + Math.random() * 0.45,
        type: chosenType,
        rotation: Math.random() * Math.PI * 2,
        vRotation: (Math.random() - 0.5) * 0.15,
      });
    }

    // Special clang metal sparks
    if (enemy.type === 'armored') {
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 6;
        particlesRef.current.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: '#ffffff',
          size: 1.5 + Math.random() * 2.5,
          life: 1.0,
          maxLife: 0.2 + Math.random() * 0.25,
          type: 'spark',
        });
      }
    }
  };

  // Core Slicing Slasher logic
  const handleSliceEnemy = (enemy: Enemy, cutX: number, cutY: number, slashAngle: number) => {
    // Determine Damage based on selected weapon multipliers
    const damage = activeSkin.damageMultiplier;
    
    if (enemy.type === 'bomb') {
      // Bombs are instantly triggered
      enemy.isSliced = true;
      enemy.slicedTime = Date.now();
      
      triggerShake(18);
      soundManager.playBoom();
      spawnSliceParticles(enemy, enemy.x, enemy.y);
      
      // Deduct Live
      setLives((prev) => {
        const l = Math.max(0, prev - 1);
        if (l === 0) {
          triggerGameOver();
        }
        return l;
      });
      return;
    }

    if (enemy.type === 'boss') {
      // Special multi-hit boss mechanics
      enemy.hp = Math.max(0, enemy.hp - damage);
      triggerShake(6);
      spawnSliceParticles(enemy, cutX, cutY);

      if (enemy.hp <= 0) {
        enemy.isSliced = true;
        enemy.sliceAngle = slashAngle;
        enemy.slicedTime = Date.now();
        
        setupSlicesHalves(enemy);
        triggerShake(25);
        soundManager.playBoom(); // Big satisfying boom!
        
        // Disable boss state
        isBossActiveRef.current = false;
        setBossActive(false);

        // Score bonus
        setScore((prev) => {
          const ns = prev + enemy.scoreValue;
          if (ns > scoreRef.current) scoreRef.current = ns;
          return ns;
        });

        // Add 50 points directly to frenzy gauge
        setFrenzyGauge((prev) => Math.min(100, prev + 30));
        
        // Spawn rewards combo banner
        addComboBanner(enemy.x, enemy.y - 40, 1, '👹 魔王討伐！ +500');
      } else {
        soundManager.playClang();
        // Spawn short HP deduct visual particles
        addComboBanner(enemy.x + (Math.random() - 0.5) * 40, enemy.y - 30, 0, `-${damage} HP!`);
      }
      return;
    }

    if (enemy.type === 'armored') {
      enemy.hp = Math.max(0, enemy.hp - damage);
      if (enemy.hp > 0) {
        // Armored block
        soundManager.playClang();
        triggerShake(3);
        spawnSliceParticles(enemy, cutX, cutY);
        // Show shield deflection hint
        addComboBanner(enemy.x, enemy.y - 30, 0, '🛡️ ガード (1/2)');
        return;
      }
    }

    // Standard complete slices
    enemy.isSliced = true;
    enemy.sliceAngle = slashAngle;
    enemy.slicedTime = Date.now();

    setupSlicesHalves(enemy);
    triggerShake(4);
    spawnSliceParticles(enemy, cutX, cutY);

    // Score Calculations
    let pointsEarned = enemy.scoreValue;
    
    // Combo multiplier logic
    swipeComboEnemiesRef.current.push(enemy.id);
    const waveCount = swipeComboEnemiesRef.current.length;
    
    if (waveCount >= 2) {
      pointsEarned = Math.floor(pointsEarned * (1 + (waveCount - 1) * 0.2));
      soundManager.playCombo(waveCount);
      // Visual feedback popup
      if (waveCount === 3) {
        addComboBanner(enemy.x, enemy.y - 35, waveCount, '三連斬 (3 Combo!)');
      } else if (waveCount === 4) {
        addComboBanner(enemy.x, enemy.y - 35, waveCount, '神速四連斬 (4 Combo!)');
      } else if (waveCount > 4) {
        addComboBanner(enemy.x, enemy.y - 45, waveCount, `極限 ${waveCount}連斬 (Mega Combo!)`);
      }
    } else {
      soundManager.playSlash(0.9 + Math.random() * 0.2);
    }

    // Update global score
    setScore((prev) => {
      const ns = prev + pointsEarned;
      if (ns > scoreRef.current) scoreRef.current = ns;
      return ns;
    });

    // Handle Frenzy Gauge build-up
    if (!isFrenzyActiveRef.current) {
      const increment = enemy.type === 'golden_slime' ? 15 : 2.5; 
      setFrenzyGauge((prev) => {
        const nextG = Math.min(100, prev + increment);
        if (nextG >= 100) {
          // Trigger Frenzy Mode auto!
          triggerFrenzyMode();
        }
        return nextG;
      });
    }
  };

  // Slice Halves separation math
  const setupSlicesHalves = (enemy: Enemy) => {
    // Slicing normal vector pointing outwards
    const normX = -Math.sin(enemy.sliceAngle);
    const normY = Math.cos(enemy.sliceAngle);
    const speedMultiplier = 2.0 + Math.random() * 1.5;

    enemy.halfLeft = {
      x: -normX * 4,
      y: -normY * 4,
      vx: -normX * speedMultiplier + (Math.random() - 0.5) * 1.5,
      vy: -normY * speedMultiplier - (Math.random() * 1.5),
      angle: 0,
      vAngle: -0.05 - Math.random() * 0.1,
      scaleX: 1,
    };

    enemy.halfRight = {
      x: normX * 4,
      y: normY * 4,
      vx: normX * speedMultiplier + (Math.random() - 0.5) * 1.5,
      vy: normY * speedMultiplier - (Math.random() * 1.5),
      angle: 0,
      vAngle: 0.05 + Math.random() * 0.1,
      scaleX: -1,
    };
  };

  // Add highly visible combo float banner
  const addComboBanner = (x: number, y: number, count: number, label: string) => {
    combosRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      x,
      y,
      count,
      color: count >= 5 ? '#f59e0b' : count >= 3 ? '#ec4899' : '#10b981',
      label,
      life: 1.0,
    });
  };

  // Frenzy Musou mode trigger
  const triggerFrenzyMode = () => {
    setIsFrenzyActive(true);
    soundManager.playFrenzy();
    triggerShake(15);
    
    // Clear out screen of active bombs to enjoy slashes
    enemiesRef.current = enemiesRef.current.filter((e) => e.type !== 'bomb');

    // Auto terminate Musou after 8 glorious seconds
    setTimeout(() => {
      setIsFrenzyActive(false);
      setFrenzyGauge(0);
    }, 8000);
  };

  // Set game over
  const triggerGameOver = () => {
    soundManager.playGameOver();
    setGameState('gameover');
  };

  // Enemy spawner core
  const spawnEnemy = (forcedType?: EnemyType) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const w = canvas.width;
    const h = canvas.height;

    // Start coordinate centered to ensure action space
    const x = w * (0.2 + Math.random() * 0.6);
    const y = h + 45;

    // Jump arc points to screen upper board
    const apexX = w / 2 + (Math.random() - 0.5) * (w * 0.3);
    const timeToApex = 95 + Math.random() * 30; // timing frames (larger values = slower motion)

    const vx = (apexX - x) / timeToApex;
    // Gravity equation solver (with reduced vertical launch force)
    const vy = -gravity * timeToApex - (1.2 + Math.random() * 1.5);

    // Pick type based on random weights
    let chosenType: EnemyType = 'normal';
    
    if (forcedType) {
      chosenType = forcedType;
    } else if (isFrenzyActiveRef.current) {
      // Slimes and normals 50/50 in Frenzy mode! No bombs can kill the user
      chosenType = Math.random() < 0.25 ? 'golden_slime' : 'normal';
    } else {
      const randVal = Math.random();
      // Incremental difficulty based on scores
      const sc = scoreRef.current;
      
      if (randVal < 0.12 && sc > 300) {
        chosenType = 'bomb';
      } else if (randVal < 0.26 && sc > 150) {
        chosenType = 'armored';
      } else if (randVal < 0.38 && sc > 500) {
        chosenType = 'fast';
      } else if (randVal < 0.43) {
        chosenType = 'golden_slime';
      } else {
        chosenType = 'normal';
      }
    }

    // Character profiles
    let emoji = '🥷';
    let labelName = '黒影兵';
    let themeColor = '#ef4444';
    let outlineColor = '#fca5a5';
    let radius = 28 + Math.random() * 6;
    let hp = 1;
    let scoreValue = 10;

    switch (chosenType) {
      case 'normal':
        emoji = '🥷';
        labelName = '下忍';
        themeColor = '#450a0a';
        outlineColor = '#ef4444';
        break;
      case 'armored':
        emoji = '🛡️';
        labelName = '甲冑武者';
        themeColor = '#1f2937';
        outlineColor = '#9ca3af';
        radius = 36;
        hp = 2; // Armors need two swipes
        scoreValue = 20;
        break;
      case 'fast':
        emoji = '🦊';
        labelName = '天狗影';
        themeColor = '#1e1b4b';
        outlineColor = '#6366f1';
        radius = 24; // tricky targets
        scoreValue = 35;
        break;
      case 'bomb':
        emoji = '💣';
        labelName = '爆発玉';
        themeColor = '#0f172a';
        outlineColor = '#b91c1c';
        scoreValue = 0;
        break;
      case 'golden_slime':
        emoji = '🐱';
        labelName = '福招まねきねこ';
        themeColor = '#78350f';
        outlineColor = '#fbbf24';
        radius = 32;
        scoreValue = 100;
        break;
    }

    enemiesRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      type: chosenType,
      x,
      y,
      vx,
      vy,
      radius,
      color: themeColor,
      outlineColor,
      emoji,
      labelName,
      hp,
      maxHp: hp,
      scoreValue,
      isSliced: false,
      sliceAngle: 0,
      slicedTime: 0,
    });
  };

  // Launch massive Boss Rasetsu
  const spawnBossDemon = () => {
    if (!canvasRef.current) return;
    const w = canvasRef.current.width;

    isBossActiveRef.current = true;
    setBossActive(true);

    soundManager.playFrenzy();
    triggerShake(15);

    enemiesRef.current.push({
      id: 'boss-demon',
      type: 'boss',
      x: w / 2,
      y: -100, // descend from top
      vx: 0,
      vy: 1.0,
      radius: 72,
      color: '#420000',
      outlineColor: '#f43f5e',
      emoji: '👹',
      labelName: '大魔王・羅刹',
      hp: 12,
      maxHp: 12,
      scoreValue: 500,
      isSliced: false,
      sliceAngle: 0,
      slicedTime: 0,
    });
  };

  // Handle Drag Input coordinates
  const getCoordinates = (e: MouseEvent | TouchEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    
    if ('touches' in e) {
      if (e.touches.length === 0) return null;
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };

  const handleDragStart = (e: MouseEvent | TouchEvent) => {
    if (gameStateRef.current !== 'playing') return;
    const coord = getCoordinates(e);
    if (!coord) return;

    isDrawingRef.current = true;
    lastPointRef.current = coord;
    trailPointsRef.current = [{ ...coord, time: Date.now() }];
    
    // Reset individual swipe combo buffer
    swipeComboEnemiesRef.current = [];
  };

  const handleDragMove = (e: MouseEvent | TouchEvent) => {
    if (gameStateRef.current !== 'playing' || !isDrawingRef.current) return;
    const coord = getCoordinates(e);
    if (!coord) return;

    if (lastPointRef.current) {
      const p1 = lastPointRef.current;
      const p2 = coord;

      // Slice angle
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

      // Check and group direct hits, then propagate slices to overlapping enemies (chain cleaving)
      const directHits: Enemy[] = [];
      enemiesRef.current.forEach((enemy) => {
        if (!enemy.isSliced) {
          const isHit = checkCircleIntersection(
            p1.x, p1.y,
            p2.x, p2.y,
            enemy.x, enemy.y,
            enemy.radius
          );
          if (isHit) {
            directHits.push(enemy);
          }
        }
      });

      if (directHits.length > 0) {
        // Collect all overlapping/clumped enemies recursively starting from the direct hits
        const toSliceSet = new Set<Enemy>(directHits);
        const queue = [...directHits];

        while (queue.length > 0) {
          const current = queue.shift()!;
          
          // Search for other survival enemies that overlap with 'current'
          enemiesRef.current.forEach((other) => {
            if (!other.isSliced && !toSliceSet.has(other)) {
              // We want to avoid chain-reacting bombs unless the player directly swiped them,
              // because chain-reacting into an unseen bomb and losing a life feels unfair.
              if (other.type !== 'bomb') {
                const dx = current.x - other.x;
                const dy = current.y - other.y;
                const distSq = dx * dx + dy * dy;
                
                // If they overlap or touch (sum of radii with some extra generous padding for perfect game feel)
                const overlapThreshold = (current.radius + other.radius) * 1.25;
                if (distSq <= overlapThreshold * overlapThreshold) {
                  toSliceSet.add(other);
                  queue.push(other);
                }
              }
            }
          });
        }

        // Slice all identified enemies in this action wave
        toSliceSet.forEach((enemy) => {
          if (!enemy.isSliced) {
            // Using the enemy's center coords to slice appropriately
            handleSliceEnemy(enemy, enemy.x, enemy.y, angle);
          }
        });
      }
    }

    trailPointsRef.current.push({ ...coord, time: Date.now() });
    lastPointRef.current = coord;

    // Prune very old trail points
    const limit = Date.now() - 250;
    trailPointsRef.current = trailPointsRef.current.filter((p) => p.time > limit);
  };

  const handleDragEnd = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
    
    // If player did a massive combo, notify main banner summary
    const comboSize = swipeComboEnemiesRef.current.length;
    if (comboSize >= 3) {
      onComboTriggered(comboSize);
      setActiveComboCount(comboSize);
      setTimeout(() => setActiveComboCount(null), 1200);
    }
    swipeComboEnemiesRef.current = [];
  };

  // Register touch event listeners defensively to bypass Chrome's passive scroll guards
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      handleDragStart(e);
    };

    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      handleDragMove(e);
    };

    const onTouchEnd = () => {
      handleDragEnd();
    };

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);

    return () => {
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
    };
  }, [gameState, activeSkin]); // reload when skin changes to apply correct stats

  // Reset function inside canvas state
  useEffect(() => {
    if (gameState === 'playing') {
      enemiesRef.current = [];
      particlesRef.current = [];
      combosRef.current = [];
      trailPointsRef.current = [];
      frameCountRef.current = 0;
      isBossActiveRef.current = false;
      setBossActive(false);
      triggerShake(5);
    }
  }, [gameState]);

  // Main Loop logic animation frame
  useEffect(() => {
    let animId: number;
    
    const update = () => {
      if (gameStateRef.current !== 'playing') {
        // Simple background display
        drawIdleState();
        animId = requestAnimationFrame(update);
        return;
      }

      frameCountRef.current++;
      const time = frameCountRef.current;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = canvas.width;
      const h = canvas.height;

      // Clean Trails older than decay window
      const now = Date.now();
      trailPointsRef.current = trailPointsRef.current.filter((p) => now - p.time < 180);

      // Spawner clock
      // Spawns faster as score builds up, or hyper spawner in frenzy
      let spawnInterval = Math.max(28, 70 - Math.floor(scoreRef.current / 300) * 4);
      if (isFrenzyActiveRef.current) {
        spawnInterval = 8; // Musou relentless spawner!
      }

      // Check if boss should trigger (every 2000 points)
      if (scoreRef.current > 0 && scoreRef.current % 1800 === 0 && !isBossActiveRef.current) {
        // Prevent instant multi boss spawns
        const bossCheck = enemiesRef.current.find((e) => e.type === 'boss');
        if (!bossCheck) {
          spawnBossDemon();
        }
      }

      // Standard spawner execution
      if (!isBossActiveRef.current) {
        if (time % spawnInterval === 0) {
          // Spawn up to 2 items in frenzy
          const countToSpawn = isFrenzyActiveRef.current ? 2 : 1;
          for (let s = 0; s < countToSpawn; s++) {
            spawnEnemy();
          }
        }
      } else {
        // Boss attacks periodically: spawns bomb shielding or quick Footmen!
        const bossEntity = enemiesRef.current.find((e) => e.type === 'boss');
        if (bossEntity && !bossEntity.isSliced) {
          if (time % 110 === 0) {
            // Drop a bomb for shield
            spawnEnemy('bomb');
          }
          if (time % 160 === 0) {
            // Throw fast ninja footmen
            spawnEnemy('fast');
          }
        }
      }

      // -----------------------------------------------------------------
      // Render calculations & transformations
      // -----------------------------------------------------------------
      ctx.save();
      
      // Perform Shake
      if (shakeIntensityRef.current > 0.2) {
        const sx = (Math.random() - 0.5) * shakeIntensityRef.current;
        const sy = (Math.random() - 0.5) * shakeIntensityRef.current;
        ctx.translate(sx, sy);
        shakeIntensityRef.current *= 0.90; // Decay shake rapidly
      }

      // Background draw
      drawScenicBackground(ctx, w, h);

      // Update and Draw Particles
      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= (1 / p.maxLife) * 0.025; // age the particles
        if (p.rotation !== undefined && p.vRotation !== undefined) {
          p.rotation += p.vRotation;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;

        if (p.type === 'spark') {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        } else if (p.type === 'star') {
          // Draw little star starbursts
          ctx.beginPath();
          ctx.translate(p.x, p.y);
          if (p.rotation !== undefined) ctx.rotate(p.rotation);
          for (let i = 0; i < 5; i++) {
            ctx.lineTo(0, -p.size);
            ctx.rotate(Math.PI / 5);
            ctx.lineTo(0, -p.size * 0.4);
            ctx.rotate(Math.PI / 5);
          }
          ctx.closePath();
          ctx.fill();
        } else if (p.type === 'bubble') {
          // Bubble outlines
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.type === 'petal') {
          // Sakura petal ellipse
          ctx.beginPath();
          ctx.translate(p.x, p.y);
          if (p.rotation !== undefined) ctx.rotate(p.rotation);
          ctx.ellipse(0, 0, p.size, p.size * 1.8, 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'smoke') {
          // Rounded puffy cloud
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
      // Filter dead particles
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

      // Update and Draw Enemies (Uncut & Sliced Halves)
      enemiesRef.current.forEach((enemy) => {
        if (!enemy.isSliced) {
          // Physics movement
          // If Boss, handle floating paths
          if (enemy.type === 'boss') {
            if (enemy.y < 120) {
              enemy.y += enemy.vy;
            } else {
              // Hover and float horizontally (slower frequencies)
              enemy.x = w / 2 + Math.sin(time / 48) * (w * 0.25);
              enemy.y = 120 + Math.sin(time / 24) * 15;
            }
          } else {
            enemy.x += enemy.vx;
            enemy.y += enemy.vy;
            enemy.vy += gravity; // Pull of physics gravity
          }

          // Check if enemy missed the board and fell past bottom
          if (enemy.y > h + 80) {
            // Check if it's an uncut live threat falling off without slashing
            if (enemy.type !== 'bomb' && enemy.type !== 'boss' && !isFrenzyActiveRef.current) {
              setLives((prev) => {
                const nl = Math.max(0, prev - 1);
                if (nl === 0) {
                  triggerGameOver();
                }
                return nl;
              });
              // flash a simple visual warning hint
              triggerShake(8);
            }
            enemy.isSliced = true; // remove cleanly
          }

          // Render normal complete form
          ctx.save();
          drawEnemyGraphics(ctx, enemy.x, enemy.y, enemy.radius, enemy, true);
          ctx.restore();

        } else {
          // Sliced form - physics apply split gravity to the two severed parts
          const age = (now - enemy.slicedTime) / 1000;
          if (age > 1.0) return; // prune

          // Physics integration
          if (enemy.halfLeft) {
            enemy.halfLeft.x += enemy.halfLeft.vx;
            enemy.halfLeft.y += enemy.halfLeft.vy;
            enemy.halfLeft.vy += gravity * 1.5;
            enemy.halfLeft.angle += enemy.halfLeft.vAngle;
          }
          if (enemy.halfRight) {
            enemy.halfRight.x += enemy.halfRight.vx;
            enemy.halfRight.y += enemy.halfRight.vy;
            enemy.halfRight.vy += gravity * 1.5;
            enemy.halfRight.angle += enemy.halfRight.vAngle;
          }

          // Render Sliced split halves
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1.0 - age);

          // Left Half Drawing
          if (enemy.halfLeft) {
            ctx.save();
            ctx.translate(enemy.x + enemy.halfLeft.x, enemy.y + enemy.halfLeft.y);
            ctx.rotate(enemy.sliceAngle + enemy.halfLeft.angle);
            
            // Clip to drawing half-plane (X <= 0)
            ctx.beginPath();
            ctx.rect(-enemy.radius * 2.5, -enemy.radius * 2.5, enemy.radius * 2.5, enemy.radius * 5.0);
            ctx.clip();
            
            drawEnemyGraphics(ctx, 0, 0, enemy.radius, enemy, false);
            ctx.restore();
          }

          // Right Half Drawing
          if (enemy.halfRight) {
            ctx.save();
            ctx.translate(enemy.x + enemy.halfRight.x, enemy.y + enemy.halfRight.y);
            ctx.rotate(enemy.sliceAngle + enemy.halfRight.angle);
            
            // Clip to drawing half-plane (X >= 0)
            ctx.beginPath();
            ctx.rect(0, -enemy.radius * 2.5, enemy.radius * 2.5, enemy.radius * 5.0);
            ctx.clip();

            drawEnemyGraphics(ctx, 0, 0, enemy.radius, enemy, false);
            ctx.restore();
          }

          ctx.restore();
        }
      });

      // Purge sliced elements older than age thresholds
      enemiesRef.current = enemiesRef.current.filter(
        (e) => !e.isSliced || (now - e.slicedTime) < 1000
      );

      // Render glowing sword trails
      drawSwordTrail(ctx);

      // Render floating combo banners
      combosRef.current.forEach((combo) => {
        combo.y -= 0.8; // float up
        combo.life -= 0.02; // decay

        ctx.save();
        ctx.globalAlpha = Math.max(0, combo.life);
        ctx.font = combo.count >= 3 ? 'bold 20px sans-serif' : 'italic 16px sans-serif';
        ctx.textAlign = 'center';
        
        // Neon glow stroke on combo text
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 4;
        ctx.strokeText(combo.label, combo.x, combo.y);

        ctx.fillStyle = combo.color;
        ctx.fillText(combo.label, combo.x, combo.y);
        ctx.restore();
      });
      combosRef.current = combosRef.current.filter((c) => c.life > 0);

      // If Boss is active, render grand header warning
      if (isBossActiveRef.current) {
        drawBossHUD(ctx, w, h);
      }

      ctx.restore(); // end shake frame offsets
      animId = requestAnimationFrame(update);
    };

    // Draw solid scenery background on initial start screens
    const drawIdleState = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const w = canvas.width;
      const h = canvas.height;
      
      drawScenicBackground(ctx, w, h);
      
      // Floating start screen cherry blossoms drifting silently
      const now = Date.now();
      if (Math.random() < 0.04) {
        particlesRef.current.push({
          x: Math.random() * w,
          y: -20,
          vx: -0.5 - Math.random() * 1.5,
          vy: 1.0 + Math.random() * 2.0,
          color: '#fbcfe8',
          size: 3 + Math.random() * 4,
          life: 1.0,
          maxLife: 4 + Math.random() * 4,
          type: 'petal',
          rotation: Math.random() * Math.PI,
          vRotation: 0.01 + Math.random() * 0.02
        });
      }

      // Draw active particles
      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.004;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation || 0);
        ctx.ellipse(0, 0, p.size, p.size * 1.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
    };

    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [gameState, activeSkin]);

  // Handle scenic rendering
  const drawScenicBackground = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // Elegant deep slate background
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (isFrenzyActiveRef.current) {
      // Bloodred Musou arena
      skyGrad.addColorStop(0, '#1a0505');
      skyGrad.addColorStop(1, '#050202');
    } else if (isBossActiveRef.current) {
      // Dark evil boss aura
      skyGrad.addColorStop(0, '#11051c');
      skyGrad.addColorStop(1, '#020005');
    } else {
      skyGrad.addColorStop(0, '#090d16');
      skyGrad.addColorStop(1, '#020408');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Decorative retro action grid or speed lines
    ctx.save();
    if (isFrenzyActiveRef.current) {
      // Draw cinematic speed streaks across background
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.15)';
      ctx.lineWidth = 1.0;
      for (let i = 0; i < 15; i++) {
        const yLine = ((frameCountRef.current * 4 + i * 40) % (h * 1.3)) - (h * 0.15);
        ctx.beginPath();
        ctx.moveTo(-50, yLine);
        ctx.lineTo(w + 50, yLine - 30);
        ctx.stroke();
      }
    } else {
      // Draw faint modern grid
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.08)';
      ctx.lineWidth = 1;
      const step = 45;
      for (let xNum = 0; xNum < w; xNum += step) {
        ctx.beginPath();
        ctx.moveTo(xNum, 0);
        ctx.lineTo(xNum, h);
        ctx.stroke();
      }
      for (let yNum = 0; yNum < h; yNum += step) {
        ctx.beginPath();
        ctx.moveTo(0, yNum);
        ctx.lineTo(w, yNum);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Subtle historical Japanese rising moon design
    ctx.save();
    ctx.beginPath();
    const moonRadius = Math.min(w, h) * 0.35;
    const moonX = w * 0.5;
    const moonY = h * 0.52;
    ctx.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
    
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, moonRadius);
    if (isFrenzyActiveRef.current) {
      moonGlow.addColorStop(0, 'rgba(239, 68, 68, 0.15)');
      moonGlow.addColorStop(1, 'rgba(239, 68, 68, 0.005)');
    } else if (isBossActiveRef.current) {
      moonGlow.addColorStop(0, 'rgba(168, 85, 247, 0.12)');
      moonGlow.addColorStop(1, 'rgba(168, 85, 247, 0.002)');
    } else {
      moonGlow.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
      moonGlow.addColorStop(1, 'rgba(255, 255, 255, 0.001)');
    }
    
    ctx.fillStyle = moonGlow;
    ctx.fill();
    ctx.restore();
  };

  // Render Sword Slasher glowing traces
  const drawSwordTrail = (ctx: CanvasRenderingContext2D) => {
    const points = trailPointsRef.current;
    if (points.length < 2) return;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Draw outer wide colorful neon energy shield
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    
    ctx.strokeStyle = activeSkin.glowColor;
    ctx.lineWidth = activeSkin.slashWidth * 2.6;
    ctx.shadowBlur = 15;
    ctx.shadowColor = activeSkin.color;
    ctx.stroke();

    // 2. Draw inner pure white sharp core
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = activeSkin.slashWidth;
    ctx.shadowBlur = 0; // reset
    ctx.stroke();

    ctx.restore();
  };

  // Draw circular enemy indicators custom graphics
  const drawEnemyGraphics = (
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    enemy: Enemy,
    drawHpBarRef: boolean
  ) => {
    // Draw base outer rings
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);

    const grad = ctx.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
    if (enemy.type === 'bomb') {
      grad.addColorStop(0, '#334155');
      grad.addColorStop(1, '#0f172a');
    } else if (enemy.type === 'golden_slime') {
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(1, '#d97706');
    } else if (enemy.type === 'armored') {
      grad.addColorStop(0, '#e5e7eb');
      grad.addColorStop(1, '#1e293b');
    } else if (enemy.type === 'fast') {
      grad.addColorStop(0, '#818cf8');
      grad.addColorStop(1, '#312e81');
    } else if (enemy.type === 'boss') {
      grad.addColorStop(0, '#fda4af');
      grad.addColorStop(1, '#4c0519');
    } else {
      // normal ninja
      grad.addColorStop(0, '#fca5a5');
      grad.addColorStop(1, '#7f1d1d');
    }

    ctx.fillStyle = grad;
    ctx.fill();

    // Stroke border
    ctx.lineWidth = enemy.type === 'boss' ? 5 : 2;
    ctx.strokeStyle = enemy.outlineColor;
    ctx.stroke();

    // Deflection cracked overlay lines on damaged armored shields
    if (enemy.type === 'armored' && enemy.hp < enemy.maxHp) {
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.5, cy - r * 0.5);
      ctx.lineTo(cx + r * 0.2, cy + r * 0.1);
      ctx.lineTo(cx - r * 0.1, cy + r * 0.6);
      ctx.stroke();
    }

    // Centered Visual Emoji character representation
    ctx.font = `${Math.floor(r * 1.15)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(enemy.emoji, cx, cy);

    // Extra ring animations for Boss
    if (enemy.type === 'boss') {
      ctx.shadowBlur = 18;
      ctx.shadowColor = '#f43f5e';
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1.18 + Math.sin(frameCountRef.current / 10) * 0.05), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Healthbars for durable targets
    if (drawHpBarRef && !enemy.isSliced && enemy.maxHp > 1) {
      const barW = r * 1.5;
      const barH = 5.5;
      const bx = cx - barW / 2;
      const by = cy + r + 10;
      
      // HP Bar background container
      ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
      ctx.fillRect(bx, by, barW, barH);
      
      // Health state filler
      const ratio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = enemy.type === 'boss' ? '#f43f5e' : '#3b82f6';
      ctx.fillRect(bx, by, barW * ratio, barH);
      
      // border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(bx, by, barW, barH);
    }
  };

  // Draw Grand Boss Status Header HUD
  const drawBossHUD = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const boss = enemiesRef.current.find((e) => e.type === 'boss');
    if (!boss || boss.isSliced) return;

    ctx.save();
    
    // 1. Title
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#f43f5e';
    ctx.textAlign = 'center';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#f43f5e';
    ctx.fillText('👹 連撃強敵襲来 : 大魔王・羅刹 👹', w / 2, 45);

    // 2. Health bar frame
    const barWidth = Math.min(w * 0.7, 450);
    const barHeight = 12;
    const bx = (w - barWidth) / 2;
    const by = 58;

    ctx.shadowBlur = 0; // reset
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(bx, by, barWidth, barHeight);

    // bar progress
    const pct = Math.max(0, boss.hp / boss.maxHp);
    const hpGrad = ctx.createLinearGradient(bx, by, bx + barWidth, by);
    hpGrad.addColorStop(0, '#be123c');
    hpGrad.addColorStop(1, '#f43f5e');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(bx, by, barWidth * pct, barHeight);

    // HP labels
    ctx.font = '11px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.ceil(boss.hp)} / ${boss.maxHp} HP`, bx + barWidth - 8, by + 10);
    
    ctx.restore();
  };

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-[60vh] md:h-[65vh] bg-slate-950 rounded-2xl border-2 border-slate-800 overflow-hidden shadow-2xl shadow-black/80 select-none cursor-crosshair touch-none"
      id="game-canvas-wrapper"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        onMouseDown={handleDragStart}
        onMouseMove={handleDragMove}
        onMouseUp={handleDragEnd}
        onMouseLeave={handleDragEnd}
        id="combat-canvas"
      />

      {/* Extreme Musou Overlay Flashes */}
      {isFrenzyActive && (
        <div className="absolute inset-0 pointer-events-none border-4 border-red-500/40 animate-pulse flex items-center justify-center">
          <div className="bg-red-950/40 px-6 py-2 rounded-xl backdrop-blur-xs border border-red-500/20">
            <h2 className="text-xl md:text-2xl font-black text-red-500 tracking-wider animate-bounce select-none">
              🔥 極・無双モード中！ 🔥
            </h2>
          </div>
        </div>
      )}

      {/* Screen Combo Huge Splash Effects */}
      {activeComboCount && (
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none animate-ping text-center select-none">
          <span className="text-3xl md:text-5xl font-black text-yellow-400 drop-shadow-[0_4px_12px_rgba(234,179,8,0.7)]">
            {activeComboCount}連斬突破！
          </span>
        </div>
      )}
    </div>
  );
}
