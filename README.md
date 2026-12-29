# isotropic-cancel

[![npm version](https://img.shields.io/npm/v/isotropic-cancel.svg)](https://www.npmjs.com/package/isotropic-cancel)
[![License](https://img.shields.io/npm/l/isotropic-cancel.svg)](https://github.com/ibi-group/isotropic-cancel/blob/main/LICENSE.md)
![](https://img.shields.io/badge/tests-passing-brightgreen.svg)
![](https://img.shields.io/badge/coverage-100%25-brightgreen.svg)

A utility that manages the cancellation of an asynchronous task with reasons, abort signals, and standardized errors.

## Why Use This?

- **One Cancellation Contract**: The same reusable `cancel({ reason, signal, silent })` semantics implemented in one place
- **AbortSignal Integration**: Bind any number of `AbortSignal` instances before or after creation, with automatic listener cleanup
- **Standardized Errors**: Generates consistent `AbortError` and `CanceledError` objects with configurable subjects and details
- **Silent Cancellation**: Cancel a task's side effects without delivering an error
- **Resource Management**: Supports `using` declarations via `Symbol.dispose`



## Installation

```bash
npm install isotropic-cancel
```



## Overview

A `Cancel` instance represents the cancelable phase of a pending task. It begins pending. It ends in exactly one of two ways:

- `cancel()` - the task should stop. Signal listeners are removed and the `onCancel` function is executed with a standardized error describing why.
- `complete()` - the task completed on its own. Signal listeners are removed and nothing else happens.

Once canceled or completed, all further `cancel` and `complete` calls are ignored. The `onCancel` function defines what cancellation means for the specific task: reject a promise, remove a queued callback, abort a controller, clear a timer, or anything else.

## Usage

```javascript
import _Cancel from 'isotropic-cancel';

const _somethingAsync = ({
    signal
} = {}) => {
    const {
            promise,
            reject,
            resolve
        } = Promise.withResolvers(),

        cancel = _Cancel({
            onCancel: ({
                error
            }) => {
                // Stop the task however is appropriate, then deliver the error.
                if (error) {
                    reject(error);
                }
            },
            signal,
            subject: 'Something async'
        });

    beginTheTask(result => {
        if (!cancel.completed) {
            cancel.complete();
            resolve(result);
        }
    });

    promise.cancel = config => {
        cancel.cancel(config);

        return promise;
    };

    return promise;
};
```



## API



### Constructor

```javascript
_Cancel(config)
```

Creates a new cancel instance. `Cancel` is created with [isotropic-make](https://github.com/ibi-group/isotropic-make), so it can be called with or without `new`.

#### Parameters

- `config` (Object, optional):
  - `details` (Object, optional): Included as the `details` of generated errors
  - `onCancel` (Function, optional): Executed exactly once when the instance is canceled, with a config object:
    - `error` (Error): The cancellation error, or `undefined` when canceled silently
    - `silent` (Boolean): Whether the cancellation was silent
  - `signal` (AbortSignal, optional): A signal to bind immediately. If it is already aborted, the instance cancels synchronously during construction.
  - `subject` (String, optional): The subject of generated error messages, as in `${subject} aborted` and `${subject} canceled`. Default: `'Task'`



### cancel(config)

Requests cancellation.

#### Parameters

- `config` (Object, optional):
  - `reason` (Error, optional): A custom error to deliver instead of the generated `CanceledError`
  - `signal` (AbortSignal, optional): When given a signal that has not yet aborted, the instance is not canceled; instead the signal is bound so that its abort cancels the instance later. When given a signal that has already aborted, the instance cancels immediately with an `AbortError` wrapping `signal.reason`.
  - `silent` (Boolean, optional): Cancel without delivering an error. `onCancel` is still executed so the task can stop, but its `error` is `undefined`. When registering a signal, the `silent` value is remembered and applied when the signal aborts. Default: `false`



#### Returns

- (Cancel): The instance, for chaining

The same signal can be bound multiple times without duplicate listeners, and multiple different signals can each be bound. When the instance settles or cancels, all listeners are removed.

### complete()

Marks the task as complete. Signal listeners are removed and any pending cancellation sources are ignored from this point on. Returns the instance.

### canceled

A read-only Boolean property indicating whether the instance was canceled.

### completed

A read-only Boolean property indicating whether the instance has ended, either by `cancel()` or by `complete()`.

### Symbol.dispose()

Completes the instance, enabling `using` declarations.

### Cancel.abortError(config)

A static factory for the standardized `AbortError`.

#### Parameters

- `config` (Object, optional):
  - `details` (Object, optional): Error details
  - `signal` (AbortSignal, optional): The aborted signal; its `reason` becomes the error's `error` property
  - `subject` (String, optional): Default: `'Task'`



#### Returns

- (Error): An [isotropic-error](https://github.com/ibi-group/isotropic-error) with `name` `'AbortError'` and message `${subject} aborted`



### Cancel.canceledError(config)

A static factory for the standardized `CanceledError`.

#### Parameters

- `config` (Object, optional):
  - `details` (Object, optional): Error details
  - `subject` (String, optional): Default: `'Task'`



#### Returns

- (Error): An [isotropic-error](https://github.com/ibi-group/isotropic-error) with `name` `'CanceledError'` and message `${subject} canceled`



## AbortListenerCollection

`Cancel` handles one task. Something that manages many tasks, like a queue, may need to react to signals without a `Cancel` instance of its own. `AbortListenerCollection` is the part of `Cancel` that keeps track of signals:

```javascript
import _AbortListenerCollection from 'isotropic-cancel/lib/abort-listener-collection.js';

const _abortListenerCollection = _AbortListenerCollection();

_abortListenerCollection.add({
    callbackFunction: signal => {
        // The signal aborted.
    },
    signal
});

// Remove every listener.
_abortListenerCollection.clear();
```

- `add({ callbackFunction, signal })` executes `callbackFunction` with the signal when it aborts. Adding the same signal again does nothing until it aborts or the listeners are cleared. It doesn't check whether the signal has already aborted.
- `clear()` removes every listener.
- `Symbol.dispose()` does the same as `clear()`, enabling `using` declarations.

`add` and `clear` return the instance.

## Errors


| Name            | Cause                         | `error` property |
| --------------- | ----------------------------- | ---------------- |
| `AbortError`    | Canceled via an `AbortSignal` | `signal.reason`  |
| `CanceledError` | Canceled without a reason     | -                |


When `cancel` is called with a `reason`, that reason is delivered as-is instead of a generated error.

## Related Packages

- [isotropic-timeout-cancel](https://github.com/ibi-group/isotropic-timeout-cancel): This class extended with a time limit
- [isotropic-later](https://github.com/ibi-group/isotropic-later): Cancelable timers built on this class
- [isotropic-error](https://github.com/ibi-group/isotropic-error): The error objects generated by this class



## Contributing

Please refer to [CONTRIBUTING.md](https://github.com/ibi-group/isotropic-cancel/blob/main/CONTRIBUTING.md) for contribution guidelines.

## Issues

If you encounter any issues, please file them at [https://github.com/ibi-group/isotropic-cancel/issues](https://github.com/ibi-group/isotropic-cancel/issues)
