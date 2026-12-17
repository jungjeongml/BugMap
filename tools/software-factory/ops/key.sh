#!/bin/sh
# Keep one encrypted key per role. Never print a private key.
set -eu
umask 077
action=${1:-}
role=${2:-}
case "$role" in
  verification|review) ;;
  *) echo 'Usage: key.sh init|public|sign verification|review' >&2; exit 1 ;;
esac
dir="$HOME/.config/bugmap-factory"
key="$dir/$role.pem"
case "$action" in
  init)
    mkdir -p "$dir"
    chmod 700 "$dir"
    if [ ! -e "$key" ]; then
      tmp=$(mktemp "$dir/.new-key.XXXXXXXX")
      trap 'rm -f "$tmp"' EXIT
      openssl genpkey -algorithm ED25519 -aes-256-cbc -out "$tmp"
      ln "$tmp" "$key"
    fi
    ;;
  public) ;;
  sign)
    [ -f "$key" ] || exit 1
    # Keep the signing key out of command arguments and the parent shell.
    BUGMAP_ATTEST_KEY=$(openssl pkcs8 -topk8 -nocrypt -in "$key" -outform DER | openssl base64 -A)
    [ -n "$BUGMAP_ATTEST_KEY" ] || exit 1
    if [ "$role" = verification ]; then
      export AUTH_TEST_DATABASE_URL=postgresql://bugmap:bugmap_local@127.0.0.1:55432/bugmap
      export MEDIA_TEST_S3_URL=http://127.0.0.1:8333
    fi
    export BUGMAP_ATTEST_KEY
    exec node tools/software-factory/attest.mjs "$role"
    ;;
  *) exit 1 ;;
esac
[ -f "$key" ] || exit 1
public=$(openssl pkey -in "$key" -pubout -outform DER | openssl base64 -A)
[ -n "$public" ] || exit 1
printf '%s %s\n' "$role" "$public"
