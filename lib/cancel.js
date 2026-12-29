import _AbortListenerCollection from './abort-listener-collection.js';
import _Error from 'isotropic-error';
import _make from 'isotropic-make';

export default _make('Cancel', {
    cancel ({
        reason,
        signal,
        silent = false
    } = {}) {
        if (this._completed) {
            return this;
        }

        if (signal && !signal.aborted) {
            // Most instances never have a signal.
            this._abortListenerCollection ??= _AbortListenerCollection();

            this._abortListenerCollection.add({
                callbackFunction: () => {
                    this.cancel({
                        signal,
                        silent
                    });
                },
                signal
            });

            return this;
        }

        this._canceled = true;
        this._completed = true;

        this._cleanUp();

        if (this._onCancelFunction) {
            this._onCancelFunction({
                error: silent ?
                    void null :
                    signal ?
                        this.constructor.abortError({
                            details: this._details,
                            signal,
                            subject: this._subject
                        }) :
                        reason ?? this.constructor.canceledError({
                            details: this._details,
                            subject: this._subject
                        }),
                silent
            });
        }

        return this;
    },
    get canceled () {
        return this._canceled;
    },
    complete () {
        if (this._completed) {
            return this;
        }

        this._completed = true;

        this._cleanUp();

        return this;
    },
    get completed () {
        return this._completed;
    },
    _cleanUp () {
        this._abortListenerCollection?.clear();

        return this;
    },
    _init ({
        details,
        onCancel,
        signal,
        subject = 'Task'
    } = {}) {
        this._abortListenerCollection = null;
        this._canceled = false;
        this._completed = false;
        this._details = details;
        this._onCancelFunction = onCancel;
        this._subject = subject;

        if (signal) {
            this.cancel({
                signal
            });
        }

        return this;
    },
    [Symbol.dispose] () {
        this.complete();
    }
}, {
    abortError ({
        details,
        signal,
        subject = 'Task'
    } = {}) {
        return _Error({
            details,
            error: signal?.reason,
            message: `${subject} aborted`,
            name: 'AbortError'
        });
    },
    canceledError ({
        details,
        subject = 'Task'
    } = {}) {
        return _Error({
            details,
            message: `${subject} canceled`,
            name: 'CanceledError'
        });
    }
});
