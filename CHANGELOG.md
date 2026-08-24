# isotropic-cancel Changelog

## 0.1.1 - 2026-08-23

### Changed

- Recommends `node ^26.7.0` / `npm ^11.19.0`.
- `repository` now uses npm's preferred object form with explicit `type` and `url` properties rather than the `github:` shorthand. This is package metadata only.

No runtime behavior changed in this release.

## 0.1.0 - 2026-07-15

Initial release. A reusable cancellation primitive for asynchronous tasks, extracted so that every cancelable Isotropic package shares one contract.

### What it does

A `Cancel` instance represents the cancelable phase of a pending task. It starts pending and ends exactly once, in one of two ways:

- `cancel({ reason, signal, silent })`: the task should stop. Signal listeners are removed and the `onCancel` function runs with a standardized error describing why.
- `complete()`: the task finished on its own. Signal listeners are removed and nothing else happens.

Subsequent `cancel` and `complete` calls are ignored, so a task cannot be canceled after it completes or completed after it is canceled.

### Features

- **`AbortSignal` integration.** Any number of signals may be bound, at construction via the `signal` option or later via `cancel({ signal })`. Listeners are registered once per signal and removed automatically when the instance settles, so no listener leaks.
- **Standardized errors.** Static `abortError` and `canceledError` factories produce `isotropic-error` instances named `AbortError` and `CanceledError`, with messages built from a configurable `subject` (default `'Task'`) and carrying the instance's `details`.
- **Silent cancellation.** `cancel({ silent: true })` runs the cancellation side effects without delivering an error, for cases where the caller already knows the task is being torn down.
- **Custom reasons.** `cancel({ reason })` delivers your own error instead of the generated `CanceledError`.
- **`using` support** through `Symbol.dispose`, which calls `complete()` at scope exit.
- **Extensible** built with `isotropic-make`, so it can be subclassed.
- Ships as native ES modules. There is no CommonJS entry point.
- Recommends `node ^26.5.0` / `npm ^11.17.0`.

### Dependencies

`isotropic-error`, `isotropic-make`.
