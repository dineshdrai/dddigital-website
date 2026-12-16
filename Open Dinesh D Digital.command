#!/bin/zsh -l
cd -- "${0:A:h}" || exit 1
portfolio_node="$(command -v node)"
if [[ -z "$portfolio_node" && -x /usr/local/bin/node ]]; then
  portfolio_node=/usr/local/bin/node
fi
if [[ -z "$portfolio_node" && -x /opt/homebrew/bin/node ]]; then
  portfolio_node=/opt/homebrew/bin/node
fi
if [[ -z "$portfolio_node" ]]; then
  print 'Node.js could not be found. Open this project in Codex and ask to restart its preview.'
  read 'portfolio_reply?Press Return to close.'
  exit 1
fi
"$portfolio_node" scripts/preview.mjs --open
portfolio_status=$?
if (( portfolio_status != 0 )); then
  read 'portfolio_reply?Press Return to close.'
fi
exit "$portfolio_status"
