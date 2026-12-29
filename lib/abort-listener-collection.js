import _make from 'isotropic-make';

export default _make('AbortListenerCollection', {
    add ({
        callbackFunction,
        signal
    }) {
        if (!this._listenerBySignalMap.has(signal)) {
            const listener = () => {
                this._listenerBySignalMap.delete(signal);
                callbackFunction(signal);
            };

            signal.addEventListener('abort', listener, {
                once: true
            });

            this._listenerBySignalMap.set(signal, listener);
        }

        return this;
    },
    clear () {
        this._listenerBySignalMap.forEach((listener, signal) => {
            signal.removeEventListener('abort', listener);
        });

        this._listenerBySignalMap.clear();

        return this;
    },
    _init () {
        this._listenerBySignalMap = new Map();

        return this;
    },
    [Symbol.dispose] () {
        this.clear();
    }
});
