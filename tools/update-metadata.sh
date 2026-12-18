#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
branch=main
repo=
version=
check=0
while [ "$#" -gt 0 ]; do
  case "$1" in
    --check) check=1; shift ;;
    --branch|--repo|--version)
      option=$1
      [ "$#" -ge 2 ] && [ -n "$2" ] || { echo "缺少参数：$1" >&2; exit 2; }
      case "$option" in
        --branch) branch=$2 ;;
        --repo) repo=$2 ;;
        --version) version=$2 ;;
      esac
      shift 2 ;;
    *) echo "未知参数：$1" >&2; exit 2 ;;
  esac
done
if [ -n "$version" ]; then
  printf '%s\n' "$version" | grep -Eq '^[0-9]+(\.[0-9]+){0,3}$' || { echo '版本应为 1 至 4 段数字，如 20261219.83000' >&2; exit 2; }
fi
# 检查模式保留现有版本，避免仅因时间流逝而报告需要更新。
if [ -z "$version" ] && [ "$check" = 0 ]; then
  timestamp=$(date -u '+%Y%m%d.%H%M%S')
  date_part=${timestamp%%.*}
  time_part=$(printf '%s\n' "${timestamp#*.}" | sed 's/^0*//')
  version="$date_part.${time_part:-0}"
fi
[ -n "$repo" ] || repo=$(git -C "$ROOT" remote get-url origin)
repo=$(printf '%s\n' "$repo" | sed -e 's|^https\{0,1\}://github.com/||' -e 's|^ssh://git@github.com/||' -e 's|^git@github.com:||' -e 's|\.git$||')
printf '%s\n' "$repo" | grep -Eq '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' || { echo '无法识别仓库，请指定 --repo owner/repo' >&2; exit 2; }
# URL 路径只接受无需转义的字符，避免生成无效安装地址。
printf '%s\n' "$branch" | grep -Eq '^[A-Za-z0-9_./-]+$' || { echo '分支名包含不支持的 URL 字符' >&2; exit 2; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT HUP INT TERM
mkdir -p "$work/files"
export META_ROOT="$ROOT" META_REPO="$repo" META_BRANCH="$branch" META_VERSION="$version" META_WORK="$work"
# 先生成并验证全部结果，再开始写入。
find "$ROOT" \( -type d \( -name '.*' -o -name node_modules -o -name tools \) ! -path "$ROOT" \) -prune -o -type f -name '*.user.js' -exec sh -c '
  for file do
    path=${file#"$META_ROOT"/}
    case "$path" in *[!a-zA-Z0-9_./-]*) echo "路径包含不支持的 URL 字符：$path" >&2; touch "$META_WORK/failed"; exit 1 ;; esac
    mkdir -p "$META_WORK/files/$(dirname "$path")"
    META_PATH=$path awk '\''
      BEGIN {
        home="https://github.com/" ENVIRON["META_REPO"]
        raw="https://raw.githubusercontent.com/" ENVIRON["META_REPO"] "/" ENVIRON["META_BRANCH"] "/" ENVIRON["META_PATH"]
        values["license"]="Apache-2.0"
        values["namespace"]=home; values["homepageURL"]=home
        values["supportURL"]=home "/issues"; values["downloadURL"]=raw; values["updateURL"]=raw
        if (ENVIRON["META_VERSION"] != "") values["version"]=ENVIRON["META_VERSION"]
      }
      /^\/\/ ==UserScript==\r?$/ { inside=1; starts++ }
      /^\/\/ ==\/UserScript==\r?$/ {
        for (key in values) if (!seen[key]) printf "// @%-13s %s\n", key, values[key]
        inside=0; ends++
      }
      {
        if (inside && $1=="//" && substr($2,1,1)=="@") {
          key=substr($2,2)
          if (key in values) {
            if (!seen[key]++) printf "// @%-13s %s\n", key, values[key]
            next
          }
        }
        print
      }
      END { if (starts != 1 || ends != 1 || inside) exit 1 }
    '\'' < "$file" > "$META_WORK/files/$path" || { echo "无效元数据：$path" >&2; touch "$META_WORK/failed"; exit 1; }
  done
' sh {} +
[ ! -f "$work/failed" ] || exit 1
export META_CHECK="$check"
find "$work/files" -type f -exec sh -c '
  for generated do
    path=${generated#"$META_WORK/files/"}
    if ! cmp -s "$generated" "$META_ROOT/$path"; then
      touch "$META_WORK/changed"
      if [ "$META_CHECK" = 1 ]; then
        printf "需要更新：%s\n" "$path"
      else
        cat "$generated" > "$META_ROOT/$path"
        printf "已更新：%s\n" "$path"
      fi
    fi
  done
' sh {} +
[ -f "$work/changed" ] || echo '元数据已是最新。'
if [ "$check" = 1 ] && [ -f "$work/changed" ]; then exit 1; fi
