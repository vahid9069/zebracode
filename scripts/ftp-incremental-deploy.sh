#!/usr/bin/env bash
set -euo pipefail

LOCAL_DIR="${1:?Usage: ftp-incremental-deploy.sh <local_dir> <target_dir>}"
RAW_TARGET_DIR="${2:-/}"
PARALLEL="${FTP_PARALLEL:-6}"

if [ -z "${FTP_SERVER:-}" ] || [ -z "${FTP_USER:-}" ] || [ -z "${LFTP_PASSWORD:-}" ]; then
  echo "Error: FTP_SERVER, FTP_USER, and LFTP_PASSWORD must be set."
  exit 1
fi

if [ ! -d "$LOCAL_DIR" ]; then
  echo "Error: Local directory '$LOCAL_DIR' does not exist."
  exit 1
fi

TARGET_DIR="$(printf '%s' "$RAW_TARGET_DIR" | tr -d "\"'\r" | xargs)"
[ -z "$TARGET_DIR" ] && TARGET_DIR="/"
MANIFEST_NAME=".deploy-hashes.txt"
REMOTE_MANIFEST="${TARGET_DIR%/}/${MANIFEST_NAME}"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

DIFF_DIR="$TMP_DIR/diff"
NEW_HASHES="$TMP_DIR/new-hashes.txt"
OLD_HASHES="$TMP_DIR/old-hashes.txt"
CHANGED_LIST="$TMP_DIR/changed-files.txt"
mkdir -p "$DIFF_DIR"
touch "$OLD_HASHES"

echo "Computing SHA-256 hashes for '$LOCAL_DIR'..."
(
  cd "$LOCAL_DIR"
  find . -type f ! -name "$MANIFEST_NAME" -print0 | sort -z | xargs -0 -r sha256sum
) > "$NEW_HASHES"

TOTAL_FILES="$(wc -l < "$NEW_HASHES" | tr -d ' ')"

LFTP_OPTS="
  set ssl:verify-certificate false;
  set ftp:ssl-allow true;
  set ftp:ssl-force false;
  set ftp:passive-mode true;
  set net:timeout 30;
  set net:max-retries 5;
  set net:reconnect-interval-base 5;
"

echo "Fetching previous deploy manifest ($REMOTE_MANIFEST) from FTP..."
lftp -u "$FTP_USER" --env-password "$FTP_SERVER" -e "
  set cmd:fail-exit false;
  $LFTP_OPTS
  get \"$REMOTE_MANIFEST\" -o \"$OLD_HASHES\";
  bye
" >/dev/null 2>&1 || true

# Compare old vs new hashes (format: "<sha256>  ./path/to/file")
# Note: when OLD_HASHES is empty (first deploy), NR == FNR would match NEW_HASHES too!
# Using an explicit emptiness check + FILENAME == ARGV[1] avoids that awk pitfall.
if [ ! -s "$OLD_HASHES" ]; then
  awk '{ sub(/^[^ ]+  /, ""); print }' "$NEW_HASHES" > "$CHANGED_LIST"
else
  awk '
    FILENAME == ARGV[1] {
      hash = $1
      sub(/^[^ ]+  /, "")
      old[$0] = hash
      next
    }
    {
      hash = $1
      sub(/^[^ ]+  /, "")
      if (!($0 in old) || old[$0] != hash) {
        print $0
      }
    }
  ' "$OLD_HASHES" "$NEW_HASHES" > "$CHANGED_LIST"
fi

CHANGED_FILES="$(wc -l < "$CHANGED_LIST" | tr -d ' ')"
SKIPPED_FILES=$((TOTAL_FILES - CHANGED_FILES))

echo "Incremental deploy summary -> Total: $TOTAL_FILES | Uploading: $CHANGED_FILES | Skipped (unchanged): $SKIPPED_FILES"

if [ "$CHANGED_FILES" -eq 0 ]; then
  echo "No files changed since last deploy. Skipping FTP upload."
  exit 0
fi

# Stage only added/modified files preserving relative directory structure
(
  cd "$LOCAL_DIR"
  while IFS= read -r relpath; do
    [ -z "$relpath" ] && continue
    cp --parents --preserve=timestamps "$relpath" "$DIFF_DIR/"
  done < "$CHANGED_LIST"
)

echo "Uploading $CHANGED_FILES changed file(s) to FTP directory: $TARGET_DIR (parallel=$PARALLEL)..."
lftp -u "$FTP_USER" --env-password "$FTP_SERVER" -e "
  set cmd:fail-exit true;
  $LFTP_OPTS
  mirror --reverse --verbose --no-perms --parallel=$PARALLEL \"$DIFF_DIR/\" \"$TARGET_DIR\";
  put \"$NEW_HASHES\" -o \"$REMOTE_MANIFEST\";
  bye
"

echo "Incremental FTP deploy completed successfully."
