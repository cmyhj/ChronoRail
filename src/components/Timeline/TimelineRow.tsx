import React from 'react';
import dayjs from 'dayjs';
import { VersionBlock } from './VersionBlock';
import { GameIcon } from '../Common/GameIcon';
import { gameColors } from '../Common/gameData';
import { CardContainer, CardBody, CardItem } from '../ui/3d-card';
import type { Game, Version, Banner } from '../../types';

interface TimelineRowProps {
  game: Game;
  versions: Version[];
  banners: Banner[];
  dateRange: {
    start: dayjs.Dayjs;
    end: dayjs.Dayjs;
  };
  totalDays: number;
  onVersionClick?: (version: Version) => void;
  todayPosition: number | null;
  isMobile?: boolean;
}

export const TimelineRow: React.FC<TimelineRowProps> = React.memo(({
  game,
  versions,
  banners,
  dateRange,
  totalDays,
  onVersionClick,
  todayPosition,
  isMobile = false,
}) => {
  const getVersionStyle = (version: Version): React.CSSProperties => {
    const versionStart = dayjs(version.startDate);
    const versionEnd = version.endDate ? dayjs(version.endDate) : versionStart.add(42, 'day');

    const startPos = Math.max(0, versionStart.diff(dateRange.start, 'day'));
    const endPos = Math.min(totalDays, versionEnd.diff(dateRange.start, 'day') + 1);

    if (startPos >= totalDays || endPos <= 0) {
      return { display: 'none' };
    }

    const left = (startPos / totalDays) * 100;
    const width = ((endPos - startPos) / totalDays) * 100;

    return {
      left: `${left}%`,
      width: `${Math.max(width, 3)}%`,
    };
  };

  const getBannerStyle = (banner: Banner): React.CSSProperties => {
    const bannerStart = dayjs(banner.startDate);
    const bannerEnd = dayjs(banner.endDate);

    const startPos = Math.max(0, bannerStart.diff(dateRange.start, 'day'));
    const endPos = Math.min(totalDays, bannerEnd.diff(dateRange.start, 'day') + 1);

    if (startPos >= totalDays || endPos <= 0) {
      return { display: 'none' };
    }

    const left = (startPos / totalDays) * 100;
    const width = ((endPos - startPos) / totalDays) * 100;

    return {
      left: `${left}%`,
      width: `${Math.max(width, 2)}%`,
    };
  };

  const visibleBanners = React.useMemo(
    () =>
      banners.filter((banner) => {
        const bannerStart = dayjs(banner.startDate);
        const bannerEnd = dayjs(banner.endDate);
        return bannerStart.isBefore(dateRange.end) && bannerEnd.isAfter(dateRange.start);
      }),
    [banners, dateRange]
  );

  const bannerGroups = React.useMemo(() => {
    const sorted = visibleBanners
      .map((banner, index) => ({
        index,
        start: dayjs(banner.startDate).diff(dateRange.start, 'day'),
        end: dayjs(banner.endDate).diff(dateRange.start, 'day'),
      }))
      .sort((a, b) => a.start - b.start || a.index - b.index);
    const groups: { indices: number[]; start: number; end: number }[] = [];
    const active: typeof groups = [];

    for (const banner of sorted) {
      let group: (typeof groups)[number] | undefined;
      for (let index = active.length - 1; index >= 0; index--) {
        if (active[index].end <= banner.start) active.splice(index, 1);
      }
      group = active.find(candidate => banner.start < candidate.end && banner.end > candidate.start);
      if (!group) {
        group = { indices: [], start: banner.start, end: banner.end };
        groups.push(group);
        active.push(group);
      }
      group.indices.push(banner.index);
    }

    return groups.map(group => group.indices);
  }, [visibleBanners, dateRange]);

  const color = game.color || gameColors[game.id] || '#6366f1';
  const bannerTooltipId = React.useId();

  const gridLines = React.useMemo(() => {
    return Array.from({ length: Math.ceil(totalDays / 7) }, (_, i) => {
      const dayNum = i * 7;
      return (dayNum / totalDays) * 100;
    });
  }, [totalDays]);

  return (
    <div className="flex border-b border-line/50 hover:bg-surface-soft transition-colors duration-150 group">
      {/* Game name column */}
      <div
        className={`shrink-0 border-r border-line/50 flex items-center gap-2 transition-colors ${
          isMobile ? 'w-24 px-2 py-3' : 'w-44 px-3 py-4'
        }`}
      >
        <div className="relative shrink-0">
          <GameIcon gameId={game.id} size={isMobile ? 20 : 24} />
          <div
            className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full border border-panel"
            style={{ backgroundColor: color }}
          />
        </div>
        <div className="min-w-0">
          <span className={`font-medium text-fg block truncate ${isMobile ? 'text-[11px]' : 'text-[13px]'}`}>
            {game.name}
          </span>
          <span className={`text-fg-4 ${isMobile ? 'text-[9px]' : 'text-[10px]'}`}>
            {versions.length}个版本
          </span>
        </div>
      </div>

      {/* Version blocks area */}
      <div className="flex-1 relative" style={{ minHeight: isMobile ? '64px' : '80px' }}>
        {/* Grid lines */}
        {gridLines.map((left, i) => (
          <div
            key={i}
            className="absolute top-0 bottom-0 w-px bg-line/20"
            style={{ left: `${left}%` }}
          />
        ))}

        {/* Today line */}
        {todayPosition !== null && (
          <>
            {/* 极淡光晕带 */}
            <div
              className="absolute top-0 bottom-0 today-halo z-[9] pointer-events-none"
              style={{
                left: `${todayPosition}%`,
                width: '28px',
                transform: 'translateX(-50%)',
              }}
            />
            {/* 渐变竖线：顶部亮、向下渐隐 */}
            <div
              className="absolute top-0 bottom-0 w-[2px] today-line z-10 pointer-events-none overflow-hidden"
              style={{ left: `${todayPosition}%`, transform: 'translateX(-50%)' }}
            >
              {/* 流动光点 ×3 接力：相位均匀错开，消除循环空窗 */}
              <div className="today-scan" />
              <div className="today-scan" style={{ animationDelay: '-0.67s' }} />
              <div className="today-scan" style={{ animationDelay: '-1.33s' }} />
            </div>
          </>
        )}

        {/* Version blocks + banner blocks */}
        <div className="absolute top-1 bottom-1 left-0 right-0">
          {versions.map((version) => {
            const style = getVersionStyle(version);
            if (style.display === 'none') return null;

            return (
              <VersionBlock
                key={version.id}
                version={version}
                gameColor={color}
                style={{
                  ...style,
                  bottom: visibleBanners.length > 0 ? '18px' : '0',
                  top: '0',
                }}
                onClick={() => onVersionClick?.(version)}
                isMobile={isMobile}
              />
            );
          })}

          {/* Banner blocks */}
          {visibleBanners.length > 0 && (
            <div className="absolute bottom-0 left-0 right-0 h-4">
              {bannerGroups.map((group) => {
                const count = group.length;
                const divider = count + 1;

                return group.map((bannerIdx, posInGroup) => {
                  const banner = visibleBanners[bannerIdx];
                  const style = getBannerStyle(banner);
                  if (style.display === 'none') return null;

                  const nameLeftPercent = ((posInGroup + 1) / divider) * 100;

                  return (
                    <div
                      key={bannerIdx}
                      role="group"
                      tabIndex={0}
                      aria-describedby={`${bannerTooltipId}-${bannerIdx}`}
                      className="absolute top-0 h-full cursor-pointer group/banner"
                      style={style}
                    >
                      <CardContainer containerClassName="h-full w-full py-0" className="h-full w-full">
                        <CardBody className="h-full w-full [transform-style:preserve-3d]">
                          <CardItem
                            translateZ={20}
                            className="w-full h-full"
                          >
                            <div
                              className="h-full rounded-sm relative overflow-hidden"
                              style={{
                                background: `linear-gradient(180deg, ${color}18, ${color}30)`,
                                border: `1px solid ${color}30`,
                              }}
                            >
                              <span
                                className="absolute top-0 bottom-0 flex items-center text-[8px] md:text-[9px] font-bold whitespace-nowrap"
                                style={{
                                  left: `${nameLeftPercent}%`,
                                  transform: 'translateX(-50%)',
                                  color: 'var(--color-version-ink)',
                                  textShadow: '0 1px 2px rgba(0,0,0,0.12)',
                                  letterSpacing: '0.3px',
                                }}
                              >
                                {banner.character}
                              </span>
                            </div>
                          </CardItem>
                        </CardBody>
                      </CardContainer>

                      <div id={`${bannerTooltipId}-${bannerIdx}`} className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-2 bg-card border border-line rounded-lg shadow-xl opacity-0 group-hover/banner:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-30">
                        <div className="text-[11px] font-medium text-fg mb-0.5">{banner.name}</div>
                        <div className="text-[10px] text-fg-2 mb-1">{banner.character}</div>
                        <div className="flex items-center gap-1.5 text-[10px] text-fg-3 tabular-nums">
                          <span>{dayjs(banner.startDate).format('MM/DD')}</span>
                          <span>→</span>
                          <span>{dayjs(banner.endDate).format('MM/DD')}</span>
                        </div>
                        <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[4px] border-transparent border-t-line" />
                      </div>
                    </div>
                  );
                });
              })}
            </div>
          )}
        </div>

        {versions.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[11px] text-fg-4">本月暂无版本</span>
          </div>
        )}
      </div>
    </div>
  );
});
