#!/usr/bin/env python3
"""
ChronoRail 自动卡池更新检查脚本
检查各游戏在当前版本结束前 21 天内，但还没有下版本卡池信息的游戏。
窗口 21 天：官方前瞻通常在版本结束前 1-3 周播出（2026-09-21 崩铁 4.6 前瞻播出时距 4.5 结束仅 16 天，
14 天窗口曾导致漏检，故放宽到 21 天）。
"""
import argparse
import json
from datetime import datetime, timedelta
from pathlib import Path

DATA_FILE = Path(__file__).resolve().parents[1] / "public" / "data" / "game-versions.json"
UPDATE_WINDOW_DAYS = 21

def check_games(data_file=DATA_FILE):
    with open(data_file, encoding="utf-8") as f:
        data = json.load(f)

    today = datetime.now().strftime("%Y-%m-%d")
    soon = (datetime.now() + timedelta(days=UPDATE_WINDOW_DAYS)).strftime("%Y-%m-%d")

    needs_update = []

    for game_id, game in data["games"].items():
        versions = game.get("versions", [])
        if not versions:
            continue

        # 明日方舟的"版本"使用活动名称（如"SideStory 月行水上"），特殊处理
        if game_id == "arknights":
            # 找当前版本（startDate <= today <= endDate）
            current = None
            for v in versions:
                if v["startDate"] <= today and v.get("endDate", "9999") >= today:
                    current = v
                    break

            if not current:
                continue

            end_date = current.get("endDate", "")
            if not end_date or end_date >= soon:
                continue

            # 检查是否有下一个版本
            has_next = False
            for v in versions:
                if v["startDate"] > today and v.get("banners") and len(v["banners"]) > 0:
                    has_next = True
                    break

            if not has_next:
                needs_update.append({
                    "game_id": game_id,
                    "game_name": game.get("gameName", game_id),
                    "current_version": current["version"],
                    "current_name": current.get("name", ""),
                    "end_date": end_date,
                    "days_left": (datetime.strptime(end_date, "%Y-%m-%d") - datetime.now()).days,
                })
            continue

        # 找当前版本（startDate <= today <= endDate）
        current = None
        for v in versions:
            if v["startDate"] <= today and v.get("endDate", "9999") >= today:
                current = v
                break

        if not current:
            continue

        # 当前版本 endDate 在 UPDATE_WINDOW_DAYS 天内？
        end_date = current.get("endDate", "")
        if not end_date or end_date >= soon:
            continue

        # 检查是否有下一个版本（startDate > today 且 startDate < endDate + 30天）
        has_next = False
        for v in versions:
            if v["startDate"] > today:
                # 检查是否已有卡池信息
                if v.get("banners") and len(v["banners"]) > 0:
                    has_next = True
                    break

        if not has_next:
            needs_update.append({
                "game_id": game_id,
                "game_name": game.get("gameName", game_id),
                "current_version": current["version"],
                "current_name": current.get("name", ""),
                "end_date": end_date,
                "days_left": (datetime.strptime(end_date, "%Y-%m-%d") - datetime.now()).days,
            })

    return needs_update

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="检查临近结束且缺少下一版本卡池的游戏")
    parser.add_argument("--data", type=Path, default=DATA_FILE, help="版本数据 JSON 路径")
    args = parser.parse_args()
    results = check_games(args.data)
    print(f"行为变更：检查窗口由 14 天统一为 {UPDATE_WINDOW_DAYS} 天，14–21 天区间会多报待更新项。")
    if results:
        print("需要更新的游戏：")
        for r in results:
            print(f"  {r['game_name']} v{r['current_version']} ({r['current_name']}) - {r['end_date']}结束，还有{r['days_left']}天")
    else:
        print("NO_UPDATE_NEEDED")
