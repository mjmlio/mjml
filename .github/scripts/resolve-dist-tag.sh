#!/usr/bin/env bash
# Resolves and validates the npm dist-tag of a release. Used by prepare-release.yml
# (before anything is tagged) and publish.yml.
# Always runs from master, never from the released branch.
#
# Env:
#   VERSION               version being released, without the leading v
#   DIST_TAG_INPUT        explicit dist-tag from the workflow form, may be empty
#   MAINTENANCE_DIST_TAG  "command.publish.distTag" of the released lerna.json,
#                         e.g. latest-4; empty on the current release line
# Writes dist_tag=<tag> to $GITHUB_OUTPUT.
set -euo pipefail

if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]]; then
  echo "::error::Invalid version: $VERSION"
  exit 1
fi

# An explicit dist_tag input always wins.
if [ -n "$DIST_TAG_INPUT" ]; then
  DIST_TAG="$DIST_TAG_INPUT"
# experimental, beta and next are shared by every release line, so a
# maintenance prerelease must say where it goes.
elif [[ "$VERSION" == *-* && -n "$MAINTENANCE_DIST_TAG" ]]; then
  echo "::error::$VERSION is a prerelease on a maintenance branch: set dist_tag explicitly"
  exit 1
# Prereleases contain a "-": pick the tag from the text after it.
elif [[ "$VERSION" == *-* ]]; then
  case "${VERSION#*-}" in
    alpha*) DIST_TAG=experimental ;;
    beta*) DIST_TAG=beta ;;
    *) DIST_TAG=next ;;
  esac
# Stable releases of a maintenance line go to its own tag.
elif [ -n "$MAINTENANCE_DIST_TAG" ]; then
  DIST_TAG="$MAINTENANCE_DIST_TAG"
else
  DIST_TAG=latest
fi

# Reject malformed tags, from the free-text input or lerna.json.
if [[ ! "$DIST_TAG" =~ ^[a-z][a-z0-9-]*$ ]]; then
  echo "::error::Invalid dist-tag: $DIST_TAG"
  exit 1
fi

if [ "$DIST_TAG" = latest ]; then
  # Never let a prerelease become the default install, even if requested.
  if [[ "$VERSION" == *-* ]]; then
    echo "::error::Prerelease $VERSION can't be published as latest"
    exit 1
  fi
  # An older version must not take latest from a newer one, even if requested.
  CURRENT_LATEST=$(npm view mjml dist-tags.latest)
  NEWEST=$(printf '%s\n%s\n' "$CURRENT_LATEST" "$VERSION" | sort -V | tail -n 1)
  if [ "$NEWEST" != "$VERSION" ]; then
    echo "::error::$VERSION is older than latest ($CURRENT_LATEST): set dist_tag explicitly"
    exit 1
  fi
fi

echo "dist_tag=$DIST_TAG" >> "$GITHUB_OUTPUT"
