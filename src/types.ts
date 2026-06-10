/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type EnemyType = 'normal' | 'armored' | 'fast' | 'bomb' | 'golden_slime' | 'boss';

export interface SlicedHalf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  scaleX: number; // used to flip the halves
}

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  outlineColor: string;
  emoji: string;
  labelName: string;
  hp: number;
  maxHp: number;
  scoreValue: number;
  
  // Cut States
  isSliced: boolean;
  sliceAngle: number; // Angle at which the slash happened in radians
  slicedTime: number; // timestamp when sliced
  halfLeft?: SlicedHalf;
  halfRight?: SlicedHalf;
}

export type ParticleType = 'spark' | 'smoke' | 'bubble' | 'petal' | 'star';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  type: ParticleType;
  rotation?: number;
  vRotation?: number;
}

export interface ComboEffect {
  id: string;
  x: number;
  y: number;
  count: number;
  color: string;
  label: string;
  life: number; // 0 to 1 decay
}

export interface WeaponSkin {
  id: string;
  name: string;
  kanji: string;
  description: string;
  price: number; // Required high score to unlock
  color: string; // Tail gradient start
  glowColor: string; // Tail outer glow
  particleType: ParticleType;
  particleColor: string;
  slashWidth: number;
  damageMultiplier: number;
}
