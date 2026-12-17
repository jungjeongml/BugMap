#!/bin/zsh
set -eu
if [[ $OSTYPE != darwin* && -z ${BUGMAP_GITHUB_TOKEN:-} ]]; then
  read -rs 'BUGMAP_GITHUB_TOKEN?BugMap GitHub token (hidden): '
  echo
  export BUGMAP_GITHUB_TOKEN
fi
exec node tools/software-factory/ops/token-check.mjs
