import React from 'react';
import { Plus } from 'lucide-react';
import { GameCard } from './GameCard';
import { Button } from '../Common/Button';
import { TextGenerateEffect } from '../ui/text-generate-effect';
import type { Game } from '../../types';

interface GameListProps {
  games: Game[];
  hiddenIds?: string[];
  onToggleHidden?: (gameId: string) => void;
  onAdd: () => void;
  onEdit: (game: Game) => void;
  onDelete: (game: Game) => void;
}

export const GameList: React.FC<GameListProps> = ({
  games,
  hiddenIds = [],
  onToggleHidden,
  onAdd,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="h-full flex flex-col overflow-auto">
      <div className="p-4 md:p-6 max-w-[1200px] mx-auto w-full">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mb-7">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-accent uppercase mb-1.5">Library</p>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-fg">
              <TextGenerateEffect words="游戏管理" duration={0.6} className="text-xl sm:text-2xl" />
            </h1>
            <p className="text-[12px] text-fg-3 mt-1">
              管理你的游戏库，自定义时间轴中显示的内容
            </p>
          </div>

          <Button
            onClick={onAdd}
            icon={<Plus size={15} />}
            size="sm"
          >
            <span className="hidden sm:inline">添加游戏</span>
          </Button>
        </div>

        {/* Game grid */}
        {games.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {games.map((game, index) => (
              <GameCard
                key={game.id}
                game={game}
                onEdit={() => onEdit(game)}
                onDelete={() => onDelete(game)}
                isHidden={hiddenIds.includes(game.id)}
                onToggleHidden={onToggleHidden ? () => onToggleHidden(game.id) : undefined}
                className={`enter ${hiddenIds.includes(game.id) ? 'opacity-50' : ''}`}
                style={{ ['--delay' as string]: `${index * 40}ms` }}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 bg-card rounded-full flex items-center justify-center mb-4 border border-line">
              <Plus size={28} className="text-fg-4" />
            </div>
            <h3 className="text-sm font-medium text-fg mb-1">
              暂无游戏
            </h3>
            <p className="text-[12px] text-fg-3 mb-4 max-w-xs">
              添加你想要追踪的游戏版本
            </p>
            <Button
              onClick={onAdd}
              icon={<Plus size={16} />}
              size="sm"
            >
              添加第一个游戏
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
