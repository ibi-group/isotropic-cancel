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
            if (!this._signalListenerMap) {
                this._signalListenerMap = new Map();
            }

            if (!this._signalListenerMap.has(signal)) {
                const listener = () => {
                    this.cancel({
                        signal,
                        silent
                    });
                };

                signal.addEventListener('abort', listener, {
                    once: true
                });

                this._signalListenerMap.set(signal, listener);
            }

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
        if (this._signalListenerMap) {
            this._signalListenerMap.forEach((listener, signal) => {
                signal.removeEventListener('abort', listener);
            });

            this._signalListenerMap = null;
        }

        return this;
    },
    _init ({
        details,
        onCancel,
        signal,
        subject = 'Task'
    } = {}) {
        this._canceled = false;
        this._completed = false;
        this._details = details;
        this._onCancelFunction = onCancel;
        this._signalListenerMap = null;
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
