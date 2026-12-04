## Done

A change is done when `npm test` passes and CI is green on the pushed commit. The signal tests in `test/server.test.js` skip on Windows, so CI is the only run that covers shutdown.

## Where code goes

`README.md`, section "Development", owns the conventions for routes, settings, dependency checks and errors. Read it before adding any of them, and update it in the same change when a convention moves.

## Comments

Write a comment for what the code cannot show: a constraint, a trade-off, a security or ordering reason, an external reference. Names carry the rest.

- **Constraint, present tense.** State the rule that binds the code today, on the line it explains. History belongs to `git log`.
- **Once, in the owner.** The module that owns a mechanism holds its rationale. Every other site, tests included, writes a pointer: ``see `server.js` ``. A test title is the comment for the lines beneath it.
- **Pinned or pointed.** A checkable fact, such as a default, a count or a platform's behaviour, is asserted by a test or names its source. For a fact about an outside service, the source is a URL.
- **Two lines.** A third line is for a security or ordering reason or an external reference. `test/comments.test.js` fails any block longer than three lines.
