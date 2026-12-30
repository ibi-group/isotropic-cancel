import _AbortListenerCollection from '../lib/abort-listener-collection.js';
import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _events from 'node:events';
import _test from 'node:test';

_test.describe('AbortListenerCollection', () => {
    _test.it('should construct abort listeners instances', () => {
        _chai.expect(_AbortListenerCollection).to.be.a('function');
        _chai.expect(_AbortListenerCollection).to.have.property('name', 'AbortListenerCollection');
        _chai.expect(new _AbortListenerCollection()).to.be.an.instanceOf(_AbortListenerCollection);
        _chai.expect(_AbortListenerCollection()).to.be.an.instanceOf(_AbortListenerCollection);
    });

    _test.it('should execute the callback function with the signal when it aborts', () => {
        const abortController = new AbortController(),
            abortListenerCollection = _AbortListenerCollection(),
            signals = [];

        _chai.expect(abortListenerCollection.add({
            callbackFunction: signal => {
                signals.push(signal);
            },
            signal: abortController.signal
        })).to.equal(abortListenerCollection);

        _chai.expect(signals).to.deep.equal([]);

        abortController.abort();

        _chai.expect(signals).to.deep.equal([
            abortController.signal
        ]);
        _chai.expect(_events.getEventListeners(abortController.signal, 'abort')).to.have.lengthOf(0);
    });

    _test.it('should only listen once to the same signal', () => {
        const abortController = new AbortController(),
            abortListenerCollection = _AbortListenerCollection(),
            callbacks = [];

        abortListenerCollection.add({
            callbackFunction: () => {
                callbacks.push('first');
            },
            signal: abortController.signal
        });

        abortListenerCollection.add({
            callbackFunction: () => {
                callbacks.push('second');
            },
            signal: abortController.signal
        });

        _chai.expect(_events.getEventListeners(abortController.signal, 'abort')).to.have.lengthOf(1);

        abortController.abort();

        _chai.expect(callbacks).to.deep.equal([
            'first'
        ]);
    });

    _test.it('should remove every listener when it is cleared or disposed', () => {
        const abortControllers = [
                new AbortController(),
                new AbortController()
            ],
            abortListenerCollection = _AbortListenerCollection(),
            addAll = () => {
                abortControllers.forEach(({
                    signal
                }) => {
                    abortListenerCollection.add({
                        callbackFunction: () => {
                            _chai.expect.fail('The callback function should not be executed');
                        },
                        signal
                    });
                });
            },
            getListenerCounts = () => abortControllers.map(({
                signal
            }) => _events.getEventListeners(signal, 'abort').length);

        addAll();
        _chai.expect(getListenerCounts()).to.deep.equal([
            1,
            1
        ]);
        _chai.expect(abortListenerCollection.clear()).to.equal(abortListenerCollection);
        _chai.expect(getListenerCounts()).to.deep.equal([
            0,
            0
        ]);

        addAll();
        _chai.expect(getListenerCounts()).to.deep.equal([
            1,
            1
        ]);
        abortListenerCollection[Symbol.dispose]();
        _chai.expect(getListenerCounts()).to.deep.equal([
            0,
            0
        ]);

        abortControllers.forEach(abortController => {
            abortController.abort();
        });
    });
});
