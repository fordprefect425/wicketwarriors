// Shared types, constants, and data for the game

export interface SkillDef {
    key: string;
    name: string;
    tier: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';
    category: 'Offensive' | 'Defensive' | 'Utility';
    description: string;
    icon: string;
    color: number;
}

export const SKILLS: SkillDef[] = [
    { key: 'extra_stump', name: 'Extra Stump', tier: 'Common', category: 'Defensive', description: '+1 HP', icon: '🏏', color: 0x22c55e },
    { key: 'wide_bat', name: 'Wide Bat', tier: 'Common', category: 'Offensive', description: '+25% hit area', icon: '🏏', color: 0xef4444 },
    { key: 'quick_singles', name: 'Quick Singles', tier: 'Common', category: 'Utility', description: '+20% move speed', icon: '👟', color: 0x3b82f6 },
    { key: 'power_surge', name: 'Power Surge', tier: 'Common', category: 'Offensive', description: '+15% ball damage', icon: '⚡', color: 0xef4444 },
    { key: 'double_shot', name: 'Double Shot', tier: 'Uncommon', category: 'Offensive', description: 'Each hit fires 2 balls', icon: '🔥', color: 0xef4444 },
    { key: 'hot_hands', name: 'Hot Hands', tier: 'Uncommon', category: 'Offensive', description: 'Perfect hits deal 2× damage', icon: '🔥', color: 0xef4444 },
    { key: 'xp_magnet', name: 'XP Magnet', tier: 'Uncommon', category: 'Utility', description: 'XP orbs attracted 3× further', icon: '🧲', color: 0x3b82f6 },
    { key: 'over_bonus', name: 'Over Bonus', tier: 'Uncommon', category: 'Offensive', description: '+8% damage per over survived', icon: '📈', color: 0xef4444 },
    { key: 'fireball_edge', name: 'Fireball Edge', tier: 'Rare', category: 'Offensive', description: 'Balls set enemies on fire (DOT)', icon: '🔥', color: 0xef4444 },
    { key: 'chain_drive', name: 'Chain Drive', tier: 'Rare', category: 'Offensive', description: 'Balls bounce to 2 extra enemies', icon: '⛓️', color: 0xef4444 },
    { key: 'maiden_over', name: 'Maiden Over', tier: 'Rare', category: 'Defensive', description: 'No damage taken = 2× next over', icon: '🛡️', color: 0x22c55e },
    { key: 'six_storm', name: 'Six Storm', tier: 'Epic', category: 'Offensive', description: 'Every 10th hit: AOE 6-ball rain', icon: '🌩️', color: 0xf59e0b },
    { key: 'duckworth_lewis', name: 'Duckworth-Lewis', tier: 'Legendary', category: 'Defensive', description: 'Below 20% HP: time slows + 2× dmg', icon: '⏳', color: 0xa855f7 },
    { key: 'spirit_of_cricket', name: 'Spirit of Cricket', tier: 'Legendary', category: 'Defensive', description: 'Revive once at 50% HP', icon: '👼', color: 0xa855f7 },
];

export interface GameState {
    playerHP: number;
    maxHP: number;
    score: number;
    over: number;
    maxOvers: number;
    hitCount: number;
    activeSkills: string[];
    damageMultiplier: number;
    speedMultiplier: number;
    hitAreaMultiplier: number;
}

export const INITIAL_GAME_STATE: GameState = {
    playerHP: 5,
    maxHP: 5,
    score: 0,
    over: 1,
    maxOvers: 6,
    hitCount: 0,
    activeSkills: [],
    damageMultiplier: 1,
    speedMultiplier: 1,
    hitAreaMultiplier: 1,
};
