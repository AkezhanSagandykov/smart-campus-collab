# Background-agent task for Issue #2 (hypothetical, Practice #13 Task 8)

This is a task an asynchronous coding agent could be given for Issue #2. It was not run as a background agent; the
same work was done in this session under the same rules, and the PR shows the result.

## Task text given to the agent

> Add a regression test for a 121-minute booking request in `smart-campus-collab` (Issue #2).
> Work on a new branch `agent/issue-2-duration-test` created from `main`. Use only the fictional data in `src/data.ts`.
> Add or change only `src/messages.test.ts`. The tests must cover 0, 120 and 121 minutes, overlap, a blocked room,
> adjacent intervals and unchanged bookings. Run `npm ci`, `npm test`, `npm run build` and `npm run lint`.
> Return the diff, the full output of those commands and a pull-request description that links Issue #1 and Issue #2.
> Do not merge, deploy or change any other file. If a step fails, stop and report the failure instead of working around it.

## Boundaries

| Item | Allowed | Forbidden |
|---|---|---|
| Files it may change | `src/messages.test.ts` (new or edited) | Everything else, especially `src/booking.ts`, `src/data.ts`, `.github/`, `package.json`, `package-lock.json` |
| Files it may read | The whole repository | Anything outside the repository checkout |
| Commands | `npm ci`, `npm test`, `npx vitest run …`, `npm run build`, `npm run lint`, read-only `git` (`status`, `diff`, `log`), `git add` / `git commit` on its own branch, `git push` of that branch only | `git push` to `main`, force push, `gh pr merge`, `npm publish`, `npm install <new package>`, deploy commands, `curl`/`wget` to arbitrary hosts |
| Runtime | 15 minutes wall clock; 1 CPU / 2 GB sandbox | Long-running servers left behind |
| Sandbox | Fresh isolated container with a clone of the repository; network only to the npm registry and GitHub | Access to the host, other repositories, production systems or the student's machine |
| Credentials | A repository-scoped token that can push branches and open pull requests, nothing else | Secrets, `.env` files, personal tokens, production credentials; the agent must not print or store any token |
| Data | Fictional bookings in `src/data.ts` | Real student data |

Branch protection on `main` (required pull request + required CI check) enforces "no direct merges" even if the agent
tried; the instructions do not rely on the agent behaving.

## What the agent must return

1. Branch `agent/issue-2-duration-test` with one or more commits that mention `refs #2`.
2. The diff (`git diff main...agent/issue-2-duration-test`).
3. The test log: full output of `npm test`, `npm run build`, `npm run lint`, and the run of the new test file before
   any message change (it must fail on the 121-minute case if the message is still the old one).
4. A pull request into `main` with: problem, changed files, test evidence, risks, `Refs #1`, `Closes #2`.

## Human approval

1. The reviewer reads the diff and checks that only `src/messages.test.ts` changed.
2. The reviewer runs the tests locally or checks the CI result on the pull request.
3. The reviewer checks that each test asserts the exact message and the decision, not only that "something" is returned.
4. The reviewer leaves comments; the agent (or the author) answers and updates the branch.
5. Only a human merges, and only when CI is green and the review decision is recorded.

## Rollback

- Before merge: close the pull request and delete the agent's branch. Nothing reaches `main`.
- After merge: `git revert -m 1 <merge commit>` on a new branch, open a pull request with the revert, and merge it after
  CI passes. Because the change touches only tests (and, for Issue #1, one message module), a revert cannot change
  booking decisions or data.
- If the agent pushed anything outside its branch or touched forbidden files: revoke its token, delete the branch,
  and record the incident in the issue.
