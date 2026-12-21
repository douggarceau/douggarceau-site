#!/usr/bin/env bash
# Push the data commit a scheduled job just made, retrying when main moves first.
# The job's files are rebuilt from scratch on every run, so when someone else changed
# the same generated file at the same moment, the job keeps its own fresh copy of that
# file; the next run rebuilds it again from everything on main.
branch="${GITHUB_REF_NAME:-main}"
for try in 1 2 3 4 5; do
  if ! git pull --rebase --no-tags origin "$branch"; then
    clash=$(git diff --name-only --diff-filter=U)
    if [ -n "$clash" ]; then
      echo "Keeping this run's copy of: $clash"
      # During a rebase, --theirs is the commit being replayed: this job's own data commit.
      git checkout --theirs -- $clash && git add -- $clash && GIT_EDITOR=true git rebase --continue \
        || { git rebase --abort 2>/dev/null || true; sleep $((try * 7)); continue; }
    else
      git rebase --abort 2>/dev/null || true
      sleep $((try * 7)); continue
    fi
  fi
  git push origin "HEAD:${branch}" && exit 0
  sleep $((try * 7))
done
echo "Could not save after 5 tries"
exit 1
