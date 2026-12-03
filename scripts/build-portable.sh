#!/usr/bin/env bash
# 打包成便携版（dist/Tarkov Task Map/），需要先在本目录 `npm install`。
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION=$(node -p "require('./package.json').version")
IGNORE='^/(dist|node_modules|\.git)'

# 卫星瓦片是运行时缓存（首次启动会自动下载）；想把它一起打进包里就：
#   INCLUDE_TILES=1 npm run build
if [ "${INCLUDE_TILES:-0}" != "1" ]; then
    IGNORE="$IGNORE|^/app/maps/satellite"
fi

npx electron-packager . "Tarkov Task Map" \
    --platform=win32 \
    --arch=x64 \
    --out=dist \
    --overwrite \
    --app-version="$VERSION" \
    --icon=app/icon.ico \
    --ignore="$IGNORE"

echo "done -> dist/Tarkov Task Map/Tarkov Task Map.exe"
